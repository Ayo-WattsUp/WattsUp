package com.ssafy.wattsup.common.response;

import java.util.List;

import lombok.Getter;

/**
 * 페이징 응답 공통 Wrapper
 * - items: 데이터 목록
 * - page: 현재 페이지 번호 (0부터 시작)
 * - size: 페이지 크기
 * - totalElements: 전체 데이터 개수
 * - totalPages: 전체 페이지 수
 */
@Getter
public class PageResponse<T> {

    private final List<T> items;
    private final int page;
    private final int size;
    private final long totalElements;
    private final int totalPages;

    public PageResponse(List<T> items, int page, int size, long totalElements, int totalPages) {
        this.items = items;
        this.page = page;
        this.size = size;
        this.totalElements = totalElements;
        this.totalPages = totalPages;
    }

    public static <T> PageResponse<T> of(org.springframework.data.domain.Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages());
    }
}
