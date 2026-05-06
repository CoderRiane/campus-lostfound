package com.campus.lostfound.controller;

import com.campus.lostfound.dto.CreateHandoverRequest;
import com.campus.lostfound.dto.PageResponse;
import com.campus.lostfound.entity.HandoverRecord;
import com.campus.lostfound.service.HandoverService;
import javax.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/handovers")
public class HandoverController {

    private final HandoverService handoverService;

    public HandoverController(HandoverService handoverService) {
        this.handoverService = handoverService;
    }

    @GetMapping
    public PageResponse<HandoverRecord> list(@RequestParam(required = false) String keyword,
                                             @RequestParam(required = false) String policeStation,
                                             @RequestParam(required = false) Integer page,
                                             @RequestParam(required = false) Integer size,
                                             @RequestHeader("X-User-Id") Long userId) {
        return handoverService.listRecords(userId, keyword, policeStation, page, size);
    }

    @PostMapping
    public HandoverRecord create(@Valid @RequestBody CreateHandoverRequest request,
                                 @RequestHeader("X-User-Id") Long userId) {
        return handoverService.create(request, userId);
    }
}
