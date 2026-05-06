package com.campus.lostfound.controller;

import com.campus.lostfound.dto.PageResponse;
import com.campus.lostfound.entity.Item;
import com.campus.lostfound.service.ItemService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/items")
public class AdminItemController {

    private final ItemService itemService;

    public AdminItemController(ItemService itemService) {
        this.itemService = itemService;
    }

    @GetMapping
    public PageResponse<Item> list(@RequestParam(required = false) String keyword,
                                   @RequestParam(required = false) String type,
                                   @RequestParam(required = false) String status,
                                   @RequestParam(required = false) String location,
                                   @RequestParam(required = false) Integer page,
                                   @RequestParam(required = false) Integer size,
                                   @RequestHeader("X-User-Id") Long userId) {
        return itemService.listItemsForAdmin(keyword, type, status, location, page, size, userId);
    }

    @GetMapping("/{itemId}")
    public Item detail(@PathVariable Long itemId,
                       @RequestHeader("X-User-Id") Long userId) {
        return itemService.getItemForAdmin(itemId, userId);
    }
}
