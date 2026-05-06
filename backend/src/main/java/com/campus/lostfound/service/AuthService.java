package com.campus.lostfound.service;

import com.campus.lostfound.dto.LoginRequest;
import com.campus.lostfound.dto.PageResponse;
import com.campus.lostfound.dto.RegisterRequest;
import com.campus.lostfound.dto.UserResponse;
import com.campus.lostfound.entity.User;
import com.campus.lostfound.exception.BusinessException;
import com.campus.lostfound.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public AuthService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public UserResponse register(RegisterRequest request) {
        String username = request.getUsername().trim();
        if (userRepository.findByUsername(username).isPresent()) {
            throw new BusinessException("用户名已存在");
        }

        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(request.getPassword().trim()));
        user.setRealName(request.getRealName().trim());
        user.setPhone(request.getPhone().trim());
        String role = "ADMIN".equals(trimToNull(request.getRole())) ? "ADMIN" : "USER";
        user.setRole(role);
        user.setStatus("正常");
        return toResponse(userRepository.save(user));
    }

    public UserResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername().trim())
                .orElseThrow(() -> new BusinessException("用户名或密码错误"));
        if (!"正常".equals(user.getStatus())) {
            throw new BusinessException("当前账号已被禁用");
        }
        String rawPassword = request.getPassword().trim();
        boolean matched = user.getPassword() != null && user.getPassword().startsWith("$2")
                ? passwordEncoder.matches(rawPassword, user.getPassword())
                : rawPassword.equals(user.getPassword());
        if (!matched) {
            throw new BusinessException("用户名或密码错误");
        }
        return toResponse(user);
    }

    public User getCurrentUser(Long userId) {
        if (userId == null) {
            throw new BusinessException("请先登录");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException("当前登录用户不存在"));
        if (!"正常".equals(user.getStatus())) {
            throw new BusinessException("当前账号已被禁用");
        }
        return user;
    }

    public UserResponse getProfile(Long userId) {
        return toResponse(getCurrentUser(userId));
    }

    public void requireAdmin(Long userId) {
        if (!"ADMIN".equals(getCurrentUser(userId).getRole())) {
            throw new BusinessException("当前账号没有管理员权限");
        }
    }

    public PageResponse<UserResponse> listUsers(Long userId,
                                                String keyword,
                                                String role,
                                                String status,
                                                Integer page,
                                                Integer size) {
        requireAdmin(userId);
        PageRequest pageable = PageRequest.of(normalizePage(page), normalizeSize(size), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<UserResponse> result = userRepository.searchForAdmin(
                trimToNull(keyword),
                trimToNull(role),
                trimToNull(status),
                pageable
        ).map(this::toResponse);
        return PageResponse.from(result);
    }

    public UserResponse updateUserStatus(Long operatorUserId, Long targetUserId, String status) {
        requireAdmin(operatorUserId);
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new BusinessException("用户不存在"));
        String normalizedStatus = trimToNull(status);
        if (!"正常".equals(normalizedStatus) && !"禁用".equals(normalizedStatus)) {
            throw new BusinessException("仅支持切换为正常或禁用");
        }
        target.setStatus(normalizedStatus);
        return toResponse(userRepository.save(target));
    }

    private UserResponse toResponse(User user) {
        UserResponse response = new UserResponse();
        response.setId(user.getId());
        response.setUsername(user.getUsername());
        response.setRealName(user.getRealName());
        response.setPhone(user.getPhone());
        response.setRole(user.getRole());
        response.setStatus(user.getStatus());
        return response;
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private int normalizePage(Integer page) {
        return page == null || page < 0 ? 0 : page;
    }

    private int normalizeSize(Integer size) {
        if (size == null || size < 1) {
            return 10;
        }
        return Math.min(size, 50);
    }
}
