package com.venturebridge.modules.messaging;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("SELECT m FROM Message m WHERE (m.sender.id = :u1 AND m.recipient.id = :u2) OR (m.sender.id = :u2 AND m.recipient.id = :u1) ORDER BY m.createdAt ASC")
    List<Message> findConversation(@Param("u1") Long userId1, @Param("u2") Long userId2);

    @Query("SELECT DISTINCT CASE WHEN m.sender.id = :userId THEN m.recipient.id ELSE m.sender.id END FROM Message m WHERE m.sender.id = :userId OR m.recipient.id = :userId")
    List<Long> findDistinctConversationPartners(@Param("userId") Long userId);

    long countByRecipientIdAndIsReadFalse(Long recipientId);

    @org.springframework.data.jpa.repository.Modifying
    @Query("UPDATE Message m SET m.isRead = true WHERE m.recipient.id = :userId AND m.sender.id = :partnerId AND m.isRead = false")
    void markConversationAsRead(@Param("userId") Long userId, @Param("partnerId") Long partnerId);
}
