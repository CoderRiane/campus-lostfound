package com.campus.lostfound.repository;

import com.campus.lostfound.entity.HandoverRecord;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HandoverRecordRepository extends JpaRepository<HandoverRecord, Long> {

    List<HandoverRecord> findAllByOrderByCreatedAtDesc();

    boolean existsByItemId(Long itemId);

    @Query("select h from HandoverRecord h " +
            "where (:keyword is null or lower(h.itemTitle) like lower(concat('%', :keyword, '%')) " +
            "or lower(h.receiptNumber) like lower(concat('%', :keyword, '%')) " +
            "or str(h.itemId) like concat('%', :keyword, '%')) " +
            "and (:policeStation is null or lower(h.policeStation) like lower(concat('%', :policeStation, '%')))")
    Page<HandoverRecord> searchForAdmin(@Param("keyword") String keyword,
                                        @Param("policeStation") String policeStation,
                                        Pageable pageable);
}
