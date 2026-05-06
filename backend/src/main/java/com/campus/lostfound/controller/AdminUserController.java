package com.campus.lostfound.controller;

import com.campus.lostfound.dto.PageResponse;
import com.campus.lostfound.dto.UpdateUserStatusRequest;
import com.campus.lostfound.dto.UserResponse;
import com.campus.lostfound.service.AuthService;
import javax.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final AuthService authService;

    public AdminUserController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping
    public PageResponse<UserResponse> list(@RequestParam(required = false) String keyword,
                                           @RequestParam(required = false) String role,
                                           @RequestParam(required = false) String status,
                                           @RequestParam(required = false) Integer page,
                                           @RequestParam(required = false) Integer size,
                                           @RequestHeader("X-User-Id") Long userId) {
        return authService.listUsers(userId, keyword, role, status, page, size);
    }

    @PostMapping("/{targetUserId}/status")
    public UserResponse updateStatus(@PathVariable Long targetUserId,
                                     @Valid @RequestBody UpdateUserStatusRequest request,
                                     @RequestHeader("X-User-Id") Long userId) {
        return authService.updateUserStatus(userId, targetUserId, request.getStatus());
    }
}
