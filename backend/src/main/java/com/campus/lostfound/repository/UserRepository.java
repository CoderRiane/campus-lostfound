package com.campus.lostfound.repository;

import com.campus.lostfound.entity.User;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    java.util.List<User> findAllByOrderByCreatedAtDesc();

    @Query("select u from User u " +
            "where (:keyword is null or lower(u.username) like lower(concat('%', :keyword, '%')) " +
            "or lower(u.realName) like lower(concat('%', :keyword, '%')) " +
            "or lower(u.phone) like lower(concat('%', :keyword, '%'))) " +
            "and (:role is null or u.role = :role) " +
            "and (:status is null or u.status = :status)")
    Page<User> searchForAdmin(@Param("keyword") String keyword,
                              @Param("role") String role,
                              @Param("status") String status,
                              Pageable pageable);
}
