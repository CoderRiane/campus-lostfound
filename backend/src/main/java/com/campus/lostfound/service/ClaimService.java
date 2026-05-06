package com.campus.lostfound.service;

import com.campus.lostfound.dto.CreateClaimRequest;
import com.campus.lostfound.dto.PageResponse;
import com.campus.lostfound.entity.ClaimRecord;
import com.campus.lostfound.entity.Item;
import com.campus.lostfound.entity.User;
import com.campus.lostfound.exception.BusinessException;
import com.campus.lostfound.repository.ClaimRecordRepository;
import com.campus.lostfound.repository.ItemRepository;
import java.util.List;
import javax.transaction.Transactional;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class ClaimService {

    private final ClaimRecordRepository claimRecordRepository;
    private final ItemRepository itemRepository;
    private final AuthService authService;

    public ClaimService(ClaimRecordRepository claimRecordRepository, ItemRepository itemRepository,
                        AuthService authService) {
        this.claimRecordRepository = claimRecordRepository;
        this.itemRepository = itemRepository;
        this.authService = authService;
    }

    public List<ClaimRecord> listClaims(Long itemId) {
        return itemId == null
                ? claimRecordRepository.findAllByOrderByCreatedAtDesc()
                : claimRecordRepository.findByItemIdOrderByCreatedAtDesc(itemId);
    }

    public PageResponse<ClaimRecord> listClaimsForAdmin(String keyword,
                                                        String status,
                                                        Integer page,
                                                        Integer size,
                                                        Long userId) {
        authService.requireAdmin(userId);
        return PageResponse.from(claimRecordRepository.searchForAdmin(
                trimToNull(keyword),
                trimToNull(status),
                PageRequest.of(normalizePage(page), normalizeSize(size), Sort.by(Sort.Direction.DESC, "createdAt"))
        ));
    }

    @Transactional
    public ClaimRecord createClaim(CreateClaimRequest request, Long userId) {
        User currentUser = authService.getCurrentUser(userId);
        Item item = itemRepository.findById(request.getItemId())
                .orElseThrow(() -> new BusinessException("未找到对应物品信息"));

        if (!"招领".equals(item.getType())) {
            throw new BusinessException("只有招领信息才能发起认领申请");
        }
        if ("已归还".equals(item.getStatus())) {
            throw new BusinessException("该物品已完成归还，不能重复认领");
        }

        ClaimRecord claimRecord = new ClaimRecord();
        claimRecord.setItemId(item.getId());
        claimRecord.setItemTitle(item.getTitle());
        claimRecord.setClaimerUserId(currentUser.getId());
        claimRecord.setClaimerName(currentUser.getRealName());
        claimRecord.setContactPhone(request.getContactPhone().trim());
        claimRecord.setClaimDescription(request.getClaimDescription().trim());
        claimRecord.setAppointmentTime(request.getAppointmentTime().trim());
        claimRecord.setEvidenceSummary(trimToNull(request.getEvidenceSummary()));
        claimRecord.setStatus("待审核");

        item.setStatus("认领处理中");
        itemRepository.save(item);
        return claimRecordRepository.save(claimRecord);
    }

    @Transactional
    public ClaimRecord approveClaim(Long claimId, String reviewRemark, Long userId) {
        authService.requireAdmin(userId);
        ClaimRecord selected = claimRecordRepository.findById(claimId)
                .orElseThrow(() -> new BusinessException("未找到认领申请"));
        Item item = itemRepository.findById(selected.getItemId())
                .orElseThrow(() -> new BusinessException("对应物品不存在"));

        selected.setStatus("已通过");
        selected.setReviewRemark(defaultRemark(reviewRemark, "核验通过，允许领取"));
        claimRecordRepository.save(selected);

        List<ClaimRecord> relatedClaims = claimRecordRepository.findByItemId(selected.getItemId());
        for (ClaimRecord claim : relatedClaims) {
            if (!claim.getId().equals(selected.getId()) && "待审核".equals(claim.getStatus())) {
                claim.setStatus("已拒绝");
                claim.setReviewRemark("该物品已由其他申请人认领成功");
                claimRecordRepository.save(claim);
            }
        }

        item.setStatus("已归还");
        itemRepository.save(item);
        return selected;
    }

    @Transactional
    public ClaimRecord rejectClaim(Long claimId, String reviewRemark, Long userId) {
        authService.requireAdmin(userId);
        ClaimRecord selected = claimRecordRepository.findById(claimId)
                .orElseThrow(() -> new BusinessException("未找到认领申请"));
        Item item = itemRepository.findById(selected.getItemId())
                .orElseThrow(() -> new BusinessException("对应物品不存在"));

        selected.setStatus("已拒绝");
        selected.setReviewRemark(defaultRemark(reviewRemark, "申请材料不足或特征不匹配"));
        claimRecordRepository.save(selected);

        boolean hasPending = false;
        for (ClaimRecord claim : claimRecordRepository.findByItemId(selected.getItemId())) {
            if ("待审核".equals(claim.getStatus())) {
                hasPending = true;
                break;
            }
        }
        if (!hasPending && !"已归还".equals(item.getStatus())) {
            item.setStatus("招领中");
            itemRepository.save(item);
        }
        return selected;
    }

    @Transactional
    public ClaimRecord cancelClaim(Long claimId, Long userId) {
        User currentUser = authService.getCurrentUser(userId);
        ClaimRecord selected = claimRecordRepository.findById(claimId)
                .orElseThrow(() -> new BusinessException("未找到认领申请"));
        if (!selected.getClaimerUserId().equals(currentUser.getId())) {
            throw new BusinessException("只能取消自己的认领申请");
        }
        if (!"待审核".equals(selected.getStatus())) {
            throw new BusinessException("当前认领申请不可取消");
        }

        selected.setStatus("已取消");
        selected.setReviewRemark("用户主动取消认领申请");
        claimRecordRepository.save(selected);

        Item item = itemRepository.findById(selected.getItemId())
                .orElseThrow(() -> new BusinessException("对应物品不存在"));
        boolean hasPending = false;
        for (ClaimRecord claim : claimRecordRepository.findByItemId(selected.getItemId())) {
            if ("待审核".equals(claim.getStatus())) {
                hasPending = true;
                break;
            }
        }
        if (!hasPending && !"已归还".equals(item.getStatus())) {
            item.setStatus("招领中");
            itemRepository.save(item);
        }
        return selected;
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private String defaultRemark(String reviewRemark, String defaultValue) {
        return StringUtils.hasText(reviewRemark) ? reviewRemark.trim() : defaultValue;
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
