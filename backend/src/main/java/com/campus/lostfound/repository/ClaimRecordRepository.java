package com.campus.lostfound.repository;

import com.campus.lostfound.entity.ClaimRecord;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClaimRecordRepository extends JpaRepository<ClaimRecord, Long> {

    List<ClaimRecord> findByItemIdOrderByCreatedAtDesc(Long itemId);

    List<ClaimRecord> findAllByOrderByCreatedAtDesc();

    List<ClaimRecord> findByItemId(Long itemId);

    List<ClaimRecord> findByClaimerUserIdOrderByCreatedAtDesc(Long claimerUserId);

    @Query("select c from ClaimRecord c " +
            "where (:keyword is null or lower(c.itemTitle) like lower(concat('%', :keyword, '%')) " +
            "or lower(c.claimerName) like lower(concat('%', :keyword, '%')) " +
            "or lower(c.contactPhone) like lower(concat('%', :keyword, '%'))) " +
            "and (:status is null or c.status = :status)")
    Page<ClaimRecord> searchForAdmin(@Param("keyword") String keyword,
                                     @Param("status") String status,
                                     Pageable pageable);
}
