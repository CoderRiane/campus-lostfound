package com.campus.lostfound.dto;

import javax.validation.constraints.NotBlank;

public class UpdateItemStatusRequest {

    @NotBlank
    private String status;

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
