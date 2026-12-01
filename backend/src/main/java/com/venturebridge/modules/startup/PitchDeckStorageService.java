package com.venturebridge.modules.startup;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.YearMonth;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PitchDeckStorageService {

    public static final long MAX_PITCH_DECK_BYTES = 20L * 1024L * 1024L; // 20 MB

    private final ObjectMapper objectMapper;

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    @Value("${app.storage.supabase.url:}")
    private String supabaseUrl;

    @Value("${app.storage.supabase.service-role-key:}")
    private String supabaseServiceRoleKey;

    @Value("${app.storage.supabase.pitch-deck-bucket:venturebridge-pitch-decks}")
    private String pitchDeckBucket;

    @Value("${app.storage.supabase.require-persistent:false}")
    private boolean requirePersistentStorage;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private volatile boolean bucketVerified = false;

    public record ValidatedPdf(String safeOriginalFilename, byte[] bytes, String sha256Checksum) {}
    public record StoredObject(String provider, String bucket, String objectPath, String logicalRef) {}

    public boolean isSupabaseConfigured() {
        return supabaseUrl != null && !supabaseUrl.isBlank()
                && supabaseServiceRoleKey != null && !supabaseServiceRoleKey.isBlank();
    }

    public boolean isPersistentStorageRequired() {
        return requirePersistentStorage || "true".equalsIgnoreCase(System.getenv("RENDER"));
    }

    public String getConfiguredProviderName() {
        return isSupabaseConfigured() ? "SUPABASE" : "LOCAL_PRIVATE";
    }

    public String getConfiguredBucketName() {
        return pitchDeckBucket != null && !pitchDeckBucket.isBlank()
                ? pitchDeckBucket.trim()
                : "venturebridge-pitch-decks";
    }

    public ValidatedPdf validateUploadedPdf(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please select a PDF pitch deck file to upload.");
        }
        if (file.getSize() > MAX_PITCH_DECK_BYTES) {
            throw new BadRequestException("Pitch deck PDF must not exceed 20 MB.");
        }

        String rawName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "pitch-deck.pdf";
        if (rawName.contains("..") || rawName.contains("/") || rawName.contains("\\")) {
            throw new BadRequestException("Invalid filename path characters detected.");
        }
        String cleanOriginal = StringUtils.cleanPath(rawName).replaceAll("[^a-zA-Z0-9._\\- ()]", "_");
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase(Locale.ENGLISH) : "";

        if (!cleanOriginal.toLowerCase(Locale.ENGLISH).endsWith(".pdf")) {
            throw new BadRequestException("Only .pdf presentation files are permitted.");
        }
        if (!contentType.isBlank() && !contentType.contains("pdf")) {
            throw new BadRequestException("Invalid MIME content type. Uploaded file must be application/pdf.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BadRequestException("Unable to read uploaded file bytes: " + ex.getMessage());
        }

        if (bytes.length < 16) {
            throw new BadRequestException("Uploaded PDF file is malformed or truncated.");
        }

        String headerStr = new String(bytes, 0, Math.min(bytes.length, 16), StandardCharsets.US_ASCII);
        if (!headerStr.startsWith("%PDF-1.") && !headerStr.startsWith("%PDF-2.")) {
            throw new BadRequestException("Invalid file signature. Only authentic PDF documents are allowed.");
        }

        String fullAscii = new String(bytes, StandardCharsets.ISO_8859_1);
        boolean hasPdfStructure = fullAscii.contains("%%EOF") && (fullAscii.contains("/Type") || fullAscii.contains("obj"));
        if (!hasPdfStructure) {
            throw new BadRequestException("Uploaded PDF failed structural integrity verification.");
        }

        // Static active-content / script check to block suspicious embedded PDF payloads
        if (fullAscii.contains("/JavaScript") || fullAscii.contains("/JS ") || fullAscii.contains("/Launch ")) {
            throw new BadRequestException("PDF rejected by security scanner: embedded scripts or launch actions are not permitted.");
        }

        String checksum = computeSha256(bytes);
        return new ValidatedPdf(cleanOriginal, bytes, checksum);
    }

    public StoredObject storePdf(Long startupId, byte[] bytes) {
        String ym = YearMonth.now().toString();
        String objectPath = "startup-" + startupId + "/" + ym + "/" + UUID.randomUUID() + ".pdf";

        if (isSupabaseConfigured()) {
            ensureSupabasePrivateBucket();
            uploadToSupabase(objectPath, bytes);
            String bucket = getConfiguredBucketName();
            return new StoredObject("SUPABASE", bucket, objectPath, "supabase:" + bucket + "/" + objectPath);
        }

        if (isPersistentStorageRequired()) {
            throw new BadRequestException(
                    "Supabase private storage (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY) is required in Render production; local filesystem uploads are ephemeral.");
        }

        log.warn("Supabase Storage credentials not configured — falling back to ephemeral LOCAL_PRIVATE disk for local development only.");
        Path target = resolveLocalPrivatePath(objectPath);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, bytes);
            return new StoredObject("LOCAL_PRIVATE", "private-uploads", objectPath, "private:pitch-decks/" + objectPath);
        } catch (IOException ex) {
            throw new BadRequestException("Failed to save pitch deck to private vault: " + ex.getMessage());
        }
    }

    public byte[] loadPdfBytes(StartupDocument doc) {
        if ("SUPABASE".equalsIgnoreCase(doc.getStorageProvider())
                || (doc.getFilePath() != null && doc.getFilePath().startsWith("supabase:"))) {
            if (!isSupabaseConfigured()) {
                throw new BadRequestException("Supabase private storage credentials are not configured on this server.");
            }
            String bucket = doc.getStorageBucket() != null && !doc.getStorageBucket().isBlank()
                    ? doc.getStorageBucket()
                    : getConfiguredBucketName();
            String objectPath = doc.getStorageObjectPath();
            if ((objectPath == null || objectPath.isBlank()) && doc.getFilePath() != null && doc.getFilePath().startsWith("supabase:")) {
                String rest = doc.getFilePath().substring("supabase:".length());
                int slash = rest.indexOf('/');
                if (slash > 0) {
                    bucket = rest.substring(0, slash);
                    objectPath = rest.substring(slash + 1);
                }
            }
            return downloadFromSupabase(bucket, objectPath);
        }

        Path localPath = resolveLegacyOrPrivateLocalPath(doc);
        if (localPath == null || !Files.exists(localPath)) {
            throw new ResourceNotFoundException("Pitch deck PDF file", "id", doc.getId());
        }
        try {
            return Files.readAllBytes(localPath);
        } catch (IOException ex) {
            throw new BadRequestException("Unable to read stored pitch deck PDF: " + ex.getMessage());
        }
    }

    public void deleteStoredObject(StartupDocument doc) {
        if (doc == null) return;
        if ("SUPABASE".equalsIgnoreCase(doc.getStorageProvider())
                || (doc.getFilePath() != null && doc.getFilePath().startsWith("supabase:"))) {
            if (!isSupabaseConfigured()) return;
            String bucket = doc.getStorageBucket() != null && !doc.getStorageBucket().isBlank()
                    ? doc.getStorageBucket()
                    : getConfiguredBucketName();
            String objectPath = doc.getStorageObjectPath();
            if (objectPath != null && !objectPath.isBlank()) {
                deleteFromSupabase(bucket, objectPath);
            }
            return;
        }
        try {
            Path p = resolveLegacyOrPrivateLocalPath(doc);
            if (p != null && Files.exists(p)) {
                Files.delete(p);
            }
        } catch (IOException ignored) {
        }
    }

    public String createShortLivedSignedUrl(StartupDocument doc, int expiresInSeconds) {
        if (!isSupabaseConfigured() || !"SUPABASE".equalsIgnoreCase(doc.getStorageProvider())) {
            return null;
        }
        int ttl = Math.max(30, Math.min(120, expiresInSeconds));
        String bucket = doc.getStorageBucket() != null ? doc.getStorageBucket() : getConfiguredBucketName();
        String objectPath = doc.getStorageObjectPath();
        if (objectPath == null || objectPath.isBlank()) return null;

        try {
            String base = normalizeSupabaseUrl();
            String url = base + "/storage/v1/object/sign/" + encodePathSegments(bucket) + "/" + encodePathSegments(objectPath);
            String body = objectMapper.writeValueAsString(Map.of("expiresIn", ttl));
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .header("apikey", supabaseServiceRoleKey)
                    .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                JsonNode node = objectMapper.readTree(resp.body());
                String signed = node.path("signedURL").asText("");
                if (!signed.isBlank()) {
                    return signed.startsWith("http") ? signed : base + "/storage/v1" + signed;
                }
            }
        } catch (Exception ex) {
            log.warn("Could not mint Supabase signed URL for docId={}: {}", doc.getId(), ex.getMessage());
        }
        return null;
    }

    public StoredObject migrateLocalToSupabase(StartupDocument doc) {
        if (!isSupabaseConfigured()) {
            throw new BadRequestException("Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before migrating local pitch decks.");
        }
        byte[] bytes = loadPdfBytes(doc);
        ensureSupabasePrivateBucket();
        String ym = YearMonth.now().toString();
        String objectPath = "startup-" + doc.getStartup().getId() + "/" + ym + "/" + UUID.randomUUID() + ".pdf";
        uploadToSupabase(objectPath, bytes);
        String bucket = getConfiguredBucketName();
        return new StoredObject("SUPABASE", bucket, objectPath, "supabase:" + bucket + "/" + objectPath);
    }

    private void ensureSupabasePrivateBucket() {
        if (bucketVerified) return;
        String base = normalizeSupabaseUrl();
        String bucket = getConfiguredBucketName();
        try {
            HttpRequest getReq = HttpRequest.newBuilder()
                    .uri(URI.create(base + "/storage/v1/bucket/" + encodePathSegments(bucket)))
                    .timeout(Duration.ofSeconds(10))
                    .header("apikey", supabaseServiceRoleKey)
                    .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                    .GET()
                    .build();
            HttpResponse<String> getResp = httpClient.send(getReq, HttpResponse.BodyHandlers.ofString());
            if (getResp.statusCode() == 200) {
                JsonNode b = objectMapper.readTree(getResp.body());
                if (b.path("public").asBoolean(true)) {
                    updateSupabaseBucketToPrivate(base, bucket);
                }
                bucketVerified = true;
                return;
            }
            Map<String, Object> createPayload = new LinkedHashMap<>();
            createPayload.put("id", bucket);
            createPayload.put("name", bucket);
            createPayload.put("public", false);
            createPayload.put("file_size_limit", MAX_PITCH_DECK_BYTES);
            createPayload.put("allowed_mime_types", List.of("application/pdf"));

            HttpRequest createReq = HttpRequest.newBuilder()
                    .uri(URI.create(base + "/storage/v1/bucket"))
                    .timeout(Duration.ofSeconds(10))
                    .header("apikey", supabaseServiceRoleKey)
                    .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(createPayload)))
                    .build();
            HttpResponse<String> createResp = httpClient.send(createReq, HttpResponse.BodyHandlers.ofString());
            if (createResp.statusCode() >= 200 && createResp.statusCode() < 300) {
                bucketVerified = true;
            } else {
                log.warn("Supabase private bucket check returned HTTP {}", createResp.statusCode());
            }
        } catch (Exception ex) {
            log.warn("Could not verify Supabase private bucket {}: {}", bucket, ex.getMessage());
        }
    }

    private void updateSupabaseBucketToPrivate(String base, String bucket) throws IOException, InterruptedException {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("public", false);
        payload.put("file_size_limit", MAX_PITCH_DECK_BYTES);
        payload.put("allowed_mime_types", List.of("application/pdf"));
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(base + "/storage/v1/bucket/" + encodePathSegments(bucket)))
                .timeout(Duration.ofSeconds(10))
                .header("apikey", supabaseServiceRoleKey)
                .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                .header("Content-Type", "application/json")
                .PUT(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                .build();
        httpClient.send(req, HttpResponse.BodyHandlers.ofString());
    }

    private void uploadToSupabase(String objectPath, byte[] bytes) {
        try {
            String base = normalizeSupabaseUrl();
            String url = base + "/storage/v1/object/" + encodePathSegments(getConfiguredBucketName()) + "/" + encodePathSegments(objectPath);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(30))
                    .header("apikey", supabaseServiceRoleKey)
                    .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                    .header("Content-Type", "application/pdf")
                    .header("x-upsert", "false")
                    .POST(HttpRequest.BodyPublishers.ofByteArray(bytes))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                throw new BadRequestException("Private storage upload failed (HTTP " + resp.statusCode() + ").");
            }
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadRequestException("Could not store pitch deck in Supabase Storage: " + ex.getMessage());
        }
    }

    private byte[] downloadFromSupabase(String bucket, String objectPath) {
        if (objectPath == null || objectPath.isBlank()) {
            throw new ResourceNotFoundException("Pitch deck object", "path", "missing");
        }
        try {
            String base = normalizeSupabaseUrl();
            String url = base + "/storage/v1/object/authenticated/" + encodePathSegments(bucket) + "/" + encodePathSegments(objectPath);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(20))
                    .header("apikey", supabaseServiceRoleKey)
                    .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                    .GET()
                    .build();
            HttpResponse<byte[]> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofByteArray());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                return resp.body();
            }
            throw new ResourceNotFoundException("Pitch deck PDF object", "path", objectPath);
        } catch (ResourceNotFoundException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadRequestException("Unable to retrieve pitch deck from private storage: " + ex.getMessage());
        }
    }

    private void deleteFromSupabase(String bucket, String objectPath) {
        try {
            String base = normalizeSupabaseUrl();
            String url = base + "/storage/v1/object/" + encodePathSegments(bucket) + "/" + encodePathSegments(objectPath);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .header("apikey", supabaseServiceRoleKey)
                    .header("Authorization", "Bearer " + supabaseServiceRoleKey)
                    .DELETE()
                    .build();
            httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        } catch (Exception ex) {
            log.warn("Failed deleting Supabase object {}: {}", objectPath, ex.getMessage());
        }
    }

    private Path resolveLocalPrivatePath(String objectPath) {
        if (objectPath == null || objectPath.contains("..")) return null;
        Path baseDir = Paths.get(uploadDir).toAbsolutePath().normalize().getParent()
                .resolve("private-uploads").resolve("pitch-decks").normalize();
        Path resolved = baseDir.resolve(objectPath).normalize();
        if (!resolved.startsWith(baseDir)) {
            throw new BadRequestException("Invalid storage path traversal attempt.");
        }
        return resolved;
    }

    private Path resolveLegacyOrPrivateLocalPath(StartupDocument doc) {
        if (doc.getStorageObjectPath() != null && !doc.getStorageObjectPath().isBlank()) {
            Path p = resolveLocalPrivatePath(doc.getStorageObjectPath());
            if (p != null && Files.exists(p)) return p;
        }
        String storedRef = doc.getFilePath();
        if (storedRef == null || storedRef.isBlank() || storedRef.contains("..")) return null;
        if (storedRef.startsWith("private:pitch-decks/")) {
            return resolveLocalPrivatePath(storedRef.substring("private:pitch-decks/".length()));
        }
        if (storedRef.startsWith("/uploads/")) {
            Path baseUpload = Paths.get(uploadDir).toAbsolutePath().normalize();
            Path resolved = baseUpload.resolve(storedRef.substring("/uploads/".length())).normalize();
            return resolved.startsWith(baseUpload) ? resolved : null;
        }
        return null;
    }

    private String normalizeSupabaseUrl() {
        String trimmed = supabaseUrl.trim();
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
            trimmed = "https://" + trimmed;
        }
        if (trimmed.endsWith("/")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        // Normalize accidental DB host (https://db.<ref>.supabase.co) to Storage/REST API host (https://<ref>.supabase.co)
        return trimmed.replaceFirst("^(https?://)db\\.([a-zA-Z0-9-]+\\.supabase\\.co)$", "$1$2");
    }

    private String encodePathSegments(String path) {
        String[] parts = path.split("/");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < parts.length; i++) {
            if (i > 0) sb.append('/');
            sb.append(URLEncoder.encode(parts[i], StandardCharsets.UTF_8).replace("+", "%20"));
        }
        return sb.toString();
    }

    private String computeSha256(byte[] bytes) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(bytes));
        } catch (Exception ex) {
            return null;
        }
    }
}
