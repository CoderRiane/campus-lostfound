package com.campus.lostfound.repository;

import com.campus.lostfound.entity.Item;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ItemRepository extends JpaRepository<Item, Long> {

    @Query("select i from Item i " +
            "where (:keyword is null or lower(i.title) like lower(concat('%', :keyword, '%')) " +
            "or lower(i.description) like lower(concat('%', :keyword, '%')) " +
            "or lower(i.location) like lower(concat('%', :keyword, '%'))) " +
            "and (:type is null or i.type = :type) " +
            "and (:category is null or i.category = :category) " +
            "and (:location is null or lower(i.location) like lower(concat('%', :location, '%'))) " +
            "and (:status is null or i.status = :status) " +
            "and (:startTime is null or i.eventTime >= :startTime) " +
            "and (:endTime is null or i.eventTime <= :endTime) " +
            "order by i.createdAt desc")
    List<Item> search(@Param("keyword") String keyword,
                      @Param("type") String type,
                      @Param("category") String category,
                      @Param("location") String location,
                      @Param("status") String status,
                      @Param("startTime") String startTime,
                      @Param("endTime") String endTime);

    long countByType(String type);

    long countByStatus(String status);

    @Query("select i.category, count(i) from Item i group by i.category order by count(i) desc")
    List<Object[]> countByCategory();

    @Query("select i.status, count(i) from Item i group by i.status order by count(i) desc")
    List<Object[]> countByStatusGroup();

    List<Item> findByPublisherIdOrderByCreatedAtDesc(Long publisherId);

    @Query("select i from Item i " +
            "where (:keyword is null or lower(i.title) like lower(concat('%', :keyword, '%')) " +
            "or lower(i.description) like lower(concat('%', :keyword, '%')) " +
            "or lower(i.location) like lower(concat('%', :keyword, '%')) " +
            "or lower(i.publisherName) like lower(concat('%', :keyword, '%'))) " +
            "and (:type is null or i.type = :type) " +
            "and (:status is null or i.status = :status) " +
            "and (:location is null or lower(i.location) like lower(concat('%', :location, '%')))")
    Page<Item> searchForAdmin(@Param("keyword") String keyword,
                              @Param("type") String type,
                              @Param("status") String status,
                              @Param("location") String location,
                              Pageable pageable);
}
