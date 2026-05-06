package com.campus.lostfound.dto;

public class UploadResponse {

    private String url;
    private String fileName;

    public UploadResponse(String url, String fileName) {
        this.url = url;
        this.fileName = fileName;
    }

    public String getUrl() {
        return url;
    }

    public String getFileName() {
        return fileName;
    }
}
