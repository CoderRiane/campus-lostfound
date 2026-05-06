package com.campus.lostfound.controller;

import com.campus.lostfound.dto.CreateItemRequest;
import com.campus.lostfound.entity.ClaimRecord;
import com.campus.lostfound.entity.Item;
import com.campus.lostfound.service.ClaimService;
import com.campus.lostfound.service.ItemService;
import com.campus.lostfound.service.UserCenterService;
import java.util.List;
import javax.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me")
public class UserCenterController {

    private final UserCenterService userCenterService;
    private final ClaimService claimService;
    private final ItemService itemService;

    public UserCenterController(UserCenterService userCenterService,
                                ClaimService claimService,
                                ItemService itemService) {
        this.userCenterService = userCenterService;
        this.claimService = claimService;
        this.itemService = itemService;
    }

    @GetMapping("/items")
    public List<Item> myItems(@RequestHeader("X-User-Id") Long userId) {
        return userCenterService.listMyItems(userId);
    }

    @GetMapping("/claims")
    public List<ClaimRecord> myClaims(@RequestHeader("X-User-Id") Long userId) {
        return userCenterService.listMyClaims(userId);
    }

    @PostMapping("/claims/{claimId}/cancel")
    public ClaimRecord cancelClaim(@PathVariable Long claimId,
                                   @RequestHeader("X-User-Id") Long userId) {
        return claimService.cancelClaim(claimId, userId);
    }

    @PostMapping("/items/{itemId}/deactivate")
    public Item deactivateItem(@PathVariable Long itemId,
                               @RequestHeader("X-User-Id") Long userId) {
        return itemService.deactivateOwnItem(itemId, userId);
    }

    @PutMapping("/items/{itemId}")
    public Item updateItem(@PathVariable Long itemId,
                           @Valid @RequestBody CreateItemRequest request,
                           @RequestHeader("X-User-Id") Long userId) {
        return itemService.updateOwnItem(itemId, request, userId);
    }

    @PostMapping("/items/{itemId}/reactivate")
    public Item reactivateItem(@PathVariable Long itemId,
                               @RequestHeader("X-User-Id") Long userId) {
        return itemService.reactivateOwnItem(itemId, userId);
    }
}
