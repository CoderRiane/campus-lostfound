package com.campus.lostfound.controller;

import com.campus.lostfound.dto.CreateClaimRequest;
import com.campus.lostfound.dto.ReviewClaimRequest;
import com.campus.lostfound.entity.ClaimRecord;
import com.campus.lostfound.service.ClaimService;
import java.util.List;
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
@RequestMapping("/api/claims")
public class ClaimController {

    private final ClaimService claimService;

    public ClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @GetMapping
    public List<ClaimRecord> list(@RequestParam(required = false) Long itemId) {
        return claimService.listClaims(itemId);
    }

    @PostMapping
    public ClaimRecord create(@Valid @RequestBody CreateClaimRequest request,
                              @RequestHeader("X-User-Id") Long userId) {
        return claimService.createClaim(request, userId);
    }

    @PostMapping("/{claimId}/approve")
    public ClaimRecord approve(@PathVariable Long claimId,
                               @RequestBody(required = false) ReviewClaimRequest request,
                               @RequestHeader("X-User-Id") Long userId) {
        String reviewRemark = request == null ? null : request.getReviewRemark();
        return claimService.approveClaim(claimId, reviewRemark, userId);
    }

    @PostMapping("/{claimId}/reject")
    public ClaimRecord reject(@PathVariable Long claimId,
                              @RequestBody(required = false) ReviewClaimRequest request,
                              @RequestHeader("X-User-Id") Long userId) {
        String reviewRemark = request == null ? null : request.getReviewRemark();
        return claimService.rejectClaim(claimId, reviewRemark, userId);
    }
}
