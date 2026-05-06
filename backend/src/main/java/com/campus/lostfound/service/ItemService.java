package com.campus.lostfound.service;

import com.campus.lostfound.dto.CreateItemRequest;
import com.campus.lostfound.dto.DashboardResponse;
import com.campus.lostfound.dto.ItemQueryRequest;
import com.campus.lostfound.dto.PageResponse;
import com.campus.lostfound.dto.UpdateItemStatusRequest;
import com.campus.lostfound.entity.ClaimRecord;
import com.campus.lostfound.entity.Item;
import com.campus.lostfound.entity.User;
import com.campus.lostfound.exception.BusinessException;
import com.campus.lostfound.repository.ClaimRecordRepository;
import com.campus.lostfound.repository.ItemRepository;
import com.campus.lostfound.repository.UserRepository;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import javax.transaction.Transactional;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class ItemService {

    private final ItemRepository itemRepository;
    private final ClaimRecordRepository claimRecordRepository;
    private final AuthService authService;
    private final UserRepository userRepository;

    public ItemService(ItemRepository itemRepository,
                       ClaimRecordRepository claimRecordRepository,
                       AuthService authService,
                       UserRepository userRepository) {
        this.itemRepository = itemRepository;
        this.claimRecordRepository = claimRecordRepository;
        this.authService = authService;
        this.userRepository = userRepository;
    }

    public List<Item> listItems(ItemQueryRequest query) {
        return enrichPublisherContacts(itemRepository.search(
                normalize(query.getKeyword()),
                normalize(query.getType()),
                normalize(query.getCategory()),
                normalize(query.getLocation()),
                normalize(query.getStatus()),
                normalize(query.getStartTime()),
                normalize(query.getEndTime())
        ));
    }

    public List<Item> listPublicItems(ItemQueryRequest query) {
        return toPublicItems(listItems(query));
    }

    public PageResponse<Item> listItemsForAdmin(String keyword,
                                                String type,
                                                String status,
                                                String location,
                                                Integer page,
                                                Integer size,
                                                Long userId) {
        authService.requireAdmin(userId);
        PageResponse<Item> response = PageResponse.from(itemRepository.searchForAdmin(
                normalize(keyword),
                normalize(type),
                normalize(status),
                normalize(location),
                PageRequest.of(normalizePage(page), normalizeSize(size), Sort.by(Sort.Direction.DESC, "createdAt"))
        ));
        response.setContent(enrichPublisherContacts(response.getContent()));
        return response;
    }

    public Item createItem(CreateItemRequest request, Long userId) {
        User currentUser = authService.getCurrentUser(userId);
        Item item = new Item();
        applyItemFields(item, request);
        item.setPublisherId(currentUser.getId());
        item.setPublisherName(currentUser.getRealName());
        item.setPublisherPhone(currentUser.getPhone());
        item.setStatus(resolveActiveStatus(item.getType()));
        return itemRepository.save(item);
    }

    public Item getItem(Long itemId) {
        Item item = itemRepository.findById(itemId)
                .orElseThrow(() -> new BusinessException("未找到对应物品"));
        fillPublisherContact(item, new HashMap<Long, String>());
        return item;
    }

    public Item getPublicItem(Long itemId) {
        return toPublicItem(getItem(itemId));
    }

    public Item getItemForAdmin(Long itemId, Long userId) {
        authService.requireAdmin(userId);
        return getItem(itemId);
    }

    public DashboardResponse buildDashboard() {
        DashboardResponse response = new DashboardResponse();
        response.setTotalItems(itemRepository.count());
        response.setLostItems(itemRepository.countByType("寻物"));
        response.setFoundItems(itemRepository.countByType("招领"));
        response.setCompletedItems(itemRepository.countByStatus("已归还"));

        List<DashboardResponse.CategoryStat> stats = new ArrayList<DashboardResponse.CategoryStat>();
        for (Object[] row : itemRepository.countByCategory()) {
            stats.add(new DashboardResponse.CategoryStat(String.valueOf(row[0]), ((Number) row[1]).longValue()));
        }
        response.setCategoryStats(stats);

        List<DashboardResponse.StatusStat> statusStats = new ArrayList<DashboardResponse.StatusStat>();
        for (Object[] row : itemRepository.countByStatusGroup()) {
            statusStats.add(new DashboardResponse.StatusStat(String.valueOf(row[0]), ((Number) row[1]).longValue()));
        }
        response.setStatusStats(statusStats);
        return response;
    }

    public Item updateStatus(Long itemId, UpdateItemStatusRequest request, Long userId) {
        authService.requireAdmin(userId);
        Item item = getItem(itemId);
        item.setStatus(request.getStatus().trim());
        return itemRepository.save(item);
    }

    @Transactional
    public Item updateOwnItem(Long itemId, CreateItemRequest request, Long userId) {
        User currentUser = authService.getCurrentUser(userId);
        Item item = getOwnedItem(itemId, currentUser.getId());

        if ("认领处理中".equals(item.getStatus())) {
            throw new BusinessException("认领处理中的招领信息暂不支持编辑");
        }
        if ("已归还".equals(item.getStatus()) || "已移交警方".equals(item.getStatus())) {
            throw new BusinessException("当前状态下的信息不支持编辑");
        }
        if (!item.getType().equals(request.getType().trim())
                && !claimRecordRepository.findByItemId(item.getId()).isEmpty()) {
            throw new BusinessException("已有认领记录的信息不能修改类型");
        }

        applyItemFields(item, request);
        item.setPublisherName(currentUser.getRealName());
        item.setPublisherPhone(currentUser.getPhone());
        if (!"已下架".equals(item.getStatus())) {
            item.setStatus(resolveActiveStatus(item.getType()));
        }
        return itemRepository.save(item);
    }

    @Transactional
    public Item deactivateOwnItem(Long itemId, Long userId) {
        User currentUser = authService.getCurrentUser(userId);
        Item item = getOwnedItem(itemId, currentUser.getId());
        if ("已下架".equals(item.getStatus())) {
            throw new BusinessException("该信息已处于下架状态");
        }
        if ("已归还".equals(item.getStatus()) || "已移交警方".equals(item.getStatus())) {
            throw new BusinessException("当前状态下的信息不能下架");
        }

        rejectPendingClaims(item.getId(), "发布者已下架该条信息");
        item.setStatus("已下架");
        return itemRepository.save(item);
    }

    @Transactional
    public Item reactivateOwnItem(Long itemId, Long userId) {
        User currentUser = authService.getCurrentUser(userId);
        Item item = getOwnedItem(itemId, currentUser.getId());
        if (!"已下架".equals(item.getStatus())) {
            throw new BusinessException("仅已下架的信息支持重新上架");
        }
        item.setStatus(hasPendingClaims(item.getId()) ? "认领处理中" : resolveActiveStatus(item.getType()));
        return itemRepository.save(item);
    }

    private Item getOwnedItem(Long itemId, Long userId) {
        Item item = getItem(itemId);
        if (!userId.equals(item.getPublisherId())) {
            throw new BusinessException("只能操作自己发布的信息");
        }
        return item;
    }

    private void applyItemFields(Item item, CreateItemRequest request) {
        item.setType(request.getType().trim());
        item.setTitle(request.getTitle().trim());
        item.setCategory(request.getCategory().trim());
        item.setLocation(request.getLocation().trim());
        item.setEventTime(request.getEventTime().trim());
        item.setDescription(request.getDescription().trim());
        item.setQuantity(trimToNull(request.getQuantity()));
        item.setBrand(trimToNull(request.getBrand()));
        item.setMaterial(trimToNull(request.getMaterial()));
        item.setModel(trimToNull(request.getModel()));
        item.setImageUrl(trimToNull(request.getImageUrl()));
        item.setSensitive(Boolean.TRUE.equals(request.getSensitive()));
        item.setValuable(Boolean.TRUE.equals(request.getValuable()));
    }

    private String resolveActiveStatus(String type) {
        return "招领".equals(type) ? "招领中" : "寻找中";
    }

    private boolean hasPendingClaims(Long itemId) {
        for (ClaimRecord claim : claimRecordRepository.findByItemId(itemId)) {
            if ("待审核".equals(claim.getStatus())) {
                return true;
            }
        }
        return false;
    }

    private void rejectPendingClaims(Long itemId, String remark) {
        for (ClaimRecord claim : claimRecordRepository.findByItemId(itemId)) {
            if ("待审核".equals(claim.getStatus())) {
                claim.setStatus("已拒绝");
                claim.setReviewRemark(remark);
                claimRecordRepository.save(claim);
            }
        }
    }

    public List<Item> enrichPublisherContacts(List<Item> items) {
        Map<Long, String> phoneCache = new HashMap<Long, String>();
        for (Item item : items) {
            fillPublisherContact(item, phoneCache);
        }
        return items;
    }

    private List<Item> toPublicItems(List<Item> items) {
        List<Item> publicItems = new ArrayList<Item>();
        for (Item item : items) {
            publicItems.add(toPublicItem(item));
        }
        return publicItems;
    }

    private Item toPublicItem(Item source) {
        if (source == null) {
            return null;
        }

        Item target = copyItem(source);
        if ("招领".equals(target.getType())) {
            maskFoundItemDetails(target);
        }
        return target;
    }

    private Item copyItem(Item source) {
        Item target = new Item();
        target.setId(source.getId());
        target.setType(source.getType());
        target.setTitle(source.getTitle());
        target.setCategory(source.getCategory());
        target.setLocation(source.getLocation());
        target.setEventTime(source.getEventTime());
        target.setPublisherId(source.getPublisherId());
        target.setPublisherName(source.getPublisherName());
        target.setPublisherPhone(source.getPublisherPhone());
        target.setDescription(source.getDescription());
        target.setQuantity(source.getQuantity());
        target.setBrand(source.getBrand());
        target.setMaterial(source.getMaterial());
        target.setModel(source.getModel());
        target.setImageUrl(source.getImageUrl());
        target.setSensitive(source.getSensitive());
        target.setValuable(source.getValuable());
        target.setStatus(source.getStatus());
        target.setCreatedAt(source.getCreatedAt());
        return target;
    }

    private void maskFoundItemDetails(Item item) {
        item.setPublisherPhone(null);
        item.setDescription("为防止冒领，详细特征仅在认领审核时核验。");
        item.setQuantity(null);
        item.setBrand(null);
        item.setMaterial(null);
        item.setModel(null);
        item.setImageUrl(null);
    }

    private void fillPublisherContact(Item item, Map<Long, String> phoneCache) {
        if (item == null || StringUtils.hasText(item.getPublisherPhone())) {
            return;
        }
        Long publisherId = item.getPublisherId();
        if (publisherId == null) {
            return;
        }
        if (phoneCache.containsKey(publisherId)) {
            item.setPublisherPhone(phoneCache.get(publisherId));
            return;
        }
        String phone = userRepository.findById(publisherId)
                .map(User::getPhone)
                .orElse(null);
        phoneCache.put(publisherId, phone);
        item.setPublisherPhone(phone);
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }

    private String normalize(String value) {
        return trimToNull(value);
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
