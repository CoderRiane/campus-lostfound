package com.campus.lostfound.controller;

import com.campus.lostfound.dto.CreateItemRequest;
import com.campus.lostfound.dto.ItemQueryRequest;
import com.campus.lostfound.dto.UpdateItemStatusRequest;
import com.campus.lostfound.entity.Item;
import com.campus.lostfound.service.ItemService;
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
@RequestMapping("/api/items")
public class ItemController {

    private final ItemService itemService;

    public ItemController(ItemService itemService) {
        this.itemService = itemService;
    }

    @GetMapping
    public List<Item> list(@RequestParam(required = false) String keyword,
                           @RequestParam(required = false) String type,
                           @RequestParam(required = false) String category,
                           @RequestParam(required = false) String location,
                           @RequestParam(required = false) String status,
                           @RequestParam(required = false) String startTime,
                           @RequestParam(required = false) String endTime) {
        ItemQueryRequest query = new ItemQueryRequest();
        query.setKeyword(keyword);
        query.setType(type);
        query.setCategory(category);
        query.setLocation(location);
        query.setStatus(status);
        query.setStartTime(startTime);
        query.setEndTime(endTime);
        return itemService.listPublicItems(query);
    }

    @GetMapping("/{itemId}")
    public Item detail(@PathVariable Long itemId) {
        return itemService.getPublicItem(itemId);
    }

    @PostMapping
    public Item create(@Valid @RequestBody CreateItemRequest request,
                       @RequestHeader("X-User-Id") Long userId) {
        return itemService.createItem(request, userId);
    }

    @PostMapping("/{itemId}/status")
    public Item updateStatus(@PathVariable Long itemId,
                             @Valid @RequestBody UpdateItemStatusRequest request,
                             @RequestHeader("X-User-Id") Long userId) {
        return itemService.updateStatus(itemId, request, userId);
    }
}
