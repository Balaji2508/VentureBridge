package com.venturebridge.modules.customer;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProcurementQueryRepository extends JpaRepository<ProcurementQuery, Long> {

    List<ProcurementQuery> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    Optional<ProcurementQuery> findByReferenceId(String referenceId);

    List<ProcurementQuery> findAllByOrderByCreatedAtDesc();

    @Query("SELECT q FROM ProcurementQuery q WHERE q.status = :status ORDER BY q.createdAt DESC")
    List<ProcurementQuery> findByStatusOrderByCreatedAtDesc(@Param("status") String status);

    @Query("SELECT q FROM ProcurementQuery q WHERE LOWER(q.subject) LIKE :search OR LOWER(q.referenceId) LIKE :search OR LOWER(q.customer.firstName) LIKE :search OR LOWER(q.customer.lastName) LIKE :search ORDER BY q.createdAt DESC")
    List<ProcurementQuery> searchQueries(@Param("search") String search);

    long countByStatus(String status);
}
