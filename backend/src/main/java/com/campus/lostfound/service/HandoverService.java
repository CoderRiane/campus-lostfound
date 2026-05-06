package com.campus.lostfound.service;

import com.campus.lostfound.dto.CreateHandoverRequest;
import com.campus.lostfound.dto.PageResponse;
import com.campus.lostfound.entity.ClaimRecord;
import com.campus.lostfound.entity.HandoverRecord;
import com.campus.lostfound.entity.Item;
import com.campus.lostfound.exception.BusinessException;
import com.campus.lostfound.repository.ClaimRecordRepository;
import com.campus.lostfound.repository.HandoverRecordRepository;
import com.campus.lostfound.repository.ItemRepository;
import java.util.List;
import javax.transaction.Transactional;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class HandoverService {

    private final HandoverRecordRepository handoverRecordRepository;
    private final ItemRepository itemRepository;
    private final ClaimRecordRepository claimRecordRepository;
    private final AuthService authService;

    public HandoverService(HandoverRecordRepository handoverRecordRepository,
                           ItemRepository itemRepository,
                           ClaimRecordRepository claimRecordRepository,
                           AuthService authService) {
        this.handoverRecordRepository = handoverRecordRepository;
        this.itemRepository = itemRepository;
        this.claimRecordRepository = claimRecordRepository;
        this.authService = authService;
    }

    public PageResponse<HandoverRecord> listRecords(Long userId,
                                                    String keyword,
                                                    String policeStation,
                                                    Integer page,
                                                    Integer size) {
        authService.requireAdmin(userId);
        return PageResponse.from(handoverRecordRepository.searchForAdmin(
                trimToNull(keyword),
                trimToNull(policeStation),
                PageRequest.of(normalizePage(page), normalizeSize(size), Sort.by(Sort.Direction.DESC, "createdAt"))
        ));
    }

    @Transactional
    public HandoverRecord create(CreateHandoverRequest request, Long userId) {
        authService.requireAdmin(userId);
        Item item = itemRepository.findById(request.getItemId())
                .orElseThrow(() -> new BusinessException("未找到对应物品"));
        if (!Boolean.TRUE.equals(item.getValuable())) {
            throw new BusinessException("仅贵重物品支持登记移交派出所记录");
        }
        if (handoverRecordRepository.existsByItemId(item.getId())) {
            throw new BusinessException("该物品已登记过移交记录");
        }

        HandoverRecord record = new HandoverRecord();
        record.setItemId(item.getId());
        record.setItemTitle(item.getTitle());
        record.setPoliceStation(request.getPoliceStation().trim());
        record.setReceiptNumber(request.getReceiptNumber().trim());
        record.setHandlerName(request.getHandlerName().trim());
        record.setRemark(trimToNull(request.getRemark()));

        for (ClaimRecord claim : claimRecordRepository.findByItemId(item.getId())) {
            if ("待审核".equals(claim.getStatus())) {
                claim.setStatus("已拒绝");
                claim.setReviewRemark("物品已移交派出所处理");
                claimRecordRepository.save(claim);
            }
        }

        item.setStatus("已移交警方");
        itemRepository.save(item);
        return handoverRecordRepository.save(record);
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
