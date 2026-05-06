package com.campus.lostfound.service;

import com.campus.lostfound.entity.ClaimRecord;
import com.campus.lostfound.entity.Item;
import com.campus.lostfound.repository.ClaimRecordRepository;
import com.campus.lostfound.repository.ItemRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class UserCenterService {

    private final ItemRepository itemRepository;
    private final ClaimRecordRepository claimRecordRepository;
    private final AuthService authService;
    private final ItemService itemService;

    public UserCenterService(ItemRepository itemRepository, ClaimRecordRepository claimRecordRepository,
                             AuthService authService,
                             ItemService itemService) {
        this.itemRepository = itemRepository;
        this.claimRecordRepository = claimRecordRepository;
        this.authService = authService;
        this.itemService = itemService;
    }

    public List<Item> listMyItems(Long userId) {
        authService.getCurrentUser(userId);
        return itemService.enrichPublisherContacts(itemRepository.findByPublisherIdOrderByCreatedAtDesc(userId));
    }

    public List<ClaimRecord> listMyClaims(Long userId) {
        authService.getCurrentUser(userId);
        return claimRecordRepository.findByClaimerUserIdOrderByCreatedAtDesc(userId);
    }
}
