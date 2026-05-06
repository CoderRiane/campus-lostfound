package com.campus.lostfound.controller;

import com.campus.lostfound.dto.PageResponse;
import com.campus.lostfound.entity.ClaimRecord;
import com.campus.lostfound.service.ClaimService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/claims")
public class AdminClaimController {

    private final ClaimService claimService;

    public AdminClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @GetMapping
    public PageResponse<ClaimRecord> list(@RequestParam(required = false) String keyword,
                                          @RequestParam(required = false) String status,
                                          @RequestParam(required = false) Integer page,
                                          @RequestParam(required = false) Integer size,
                                          @RequestHeader("X-User-Id") Long userId) {
        return claimService.listClaimsForAdmin(keyword, status, page, size, userId);
    }
}
