package com.venturebridge.modules.support;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long> {
    List<SupportTicket> findByRequesterIdOrderByUpdatedAtDesc(Long requesterId);
    List<SupportTicket> findAllByOrderByUpdatedAtDesc();
    List<SupportTicket> findByStatusOrderByUpdatedAtDesc(String status);
    long countByStatusIn(List<String> statuses);

    @Query("SELECT t FROM SupportTicket t JOIN t.requester r WHERE " +
           "LOWER(t.referenceId) LIKE :q OR LOWER(t.subject) LIKE :q OR " +
           "LOWER(t.description) LIKE :q OR LOWER(r.firstName) LIKE :q OR " +
           "LOWER(r.lastName) LIKE :q OR LOWER(r.email) LIKE :q " +
           "ORDER BY t.updatedAt DESC")
    List<SupportTicket> searchTickets(@Param("q") String q);
}
