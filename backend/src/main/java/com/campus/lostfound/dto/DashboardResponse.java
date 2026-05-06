package com.campus.lostfound.dto;

import java.util.List;

public class DashboardResponse {

    private long totalItems;
    private long lostItems;
    private long foundItems;
    private long completedItems;
    private List<CategoryStat> categoryStats;
    private List<StatusStat> statusStats;

    public long getTotalItems() {
        return totalItems;
    }

    public void setTotalItems(long totalItems) {
        this.totalItems = totalItems;
    }

    public long getLostItems() {
        return lostItems;
    }

    public void setLostItems(long lostItems) {
        this.lostItems = lostItems;
    }

    public long getFoundItems() {
        return foundItems;
    }

    public void setFoundItems(long foundItems) {
        this.foundItems = foundItems;
    }

    public long getCompletedItems() {
        return completedItems;
    }

    public void setCompletedItems(long completedItems) {
        this.completedItems = completedItems;
    }

    public List<CategoryStat> getCategoryStats() {
        return categoryStats;
    }

    public void setCategoryStats(List<CategoryStat> categoryStats) {
        this.categoryStats = categoryStats;
    }

    public List<StatusStat> getStatusStats() {
        return statusStats;
    }

    public void setStatusStats(List<StatusStat> statusStats) {
        this.statusStats = statusStats;
    }

    public static class CategoryStat {
        private String category;
        private long count;

        public CategoryStat(String category, long count) {
            this.category = category;
            this.count = count;
        }

        public String getCategory() {
            return category;
        }

        public long getCount() {
            return count;
        }
    }

    public static class StatusStat {
        private String status;
        private long count;

        public StatusStat(String status, long count) {
            this.status = status;
            this.count = count;
        }

        public String getStatus() {
            return status;
        }

        public long getCount() {
            return count;
        }
    }
}
