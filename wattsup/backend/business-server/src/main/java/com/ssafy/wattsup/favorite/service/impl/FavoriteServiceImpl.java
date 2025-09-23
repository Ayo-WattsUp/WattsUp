package com.ssafy.wattsup.favorite.service.impl;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ssafy.wattsup.favorite.domain.Favorite;
import com.ssafy.wattsup.favorite.repository.FavoriteRepository;
import com.ssafy.wattsup.favorite.service.FavoriteService;
import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;

@Service
@Transactional(readOnly = true)
public class FavoriteServiceImpl implements FavoriteService {

    private static final int MAX_LIMIT = 100;
    private final FavoriteRepository favoriteRepository;

    public FavoriteServiceImpl(FavoriteRepository favoriteRepository) {
        this.favoriteRepository = favoriteRepository;
    }

    @Override
    public Page<Favorite> listFavorites(Long userId, int page, int limit) {
        validatePaginationParams(page, limit);
        
        Pageable pageable = PageRequest.of(page, Math.min(limit, MAX_LIMIT), 
            Sort.by(Sort.Direction.DESC, "createdAt"));
            
        return favoriteRepository.findByUserIdWithProduct(userId, pageable);
    }

    @Override
    @Transactional
    public Favorite addFavorite(Long userId, Long productId) {
        if (favoriteRepository.existsByUserIdAndProductId(userId, productId)) {
            throw new ApiException(ErrorCode.CONFLICT, "이미 즐겨찾기에 추가된 제품입니다.");
        }
        
        Favorite favorite = Favorite.of(userId, productId);
        return favoriteRepository.save(favorite);
    }

    @Override
    @Transactional
    public void removeFavorite(Long userId, Long favoriteId) {
        // 성능 개선: 한 번의 쿼리로 조건 확인 및 삭제
        int deletedCount = favoriteRepository.deleteByFavoriteIdAndUserId(favoriteId, userId);
        
        if (deletedCount == 0) {
            // 존재하지 않거나 소유자가 아님
            boolean exists = favoriteRepository.existsByFavoriteId(favoriteId);
            if (!exists) {
                throw new ApiException(ErrorCode.NOT_FOUND, "즐겨찾기를 찾을 수 없습니다.");
            } else {
                throw new ApiException(ErrorCode.FORBIDDEN, "다른 사용자의 즐겨찾기는 삭제할 수 없습니다.");
            }
        }
    }

    @Override
    public long countByUserId(Long userId) {
        return favoriteRepository.countByUserId(userId);
    }

    @Override
    public boolean isFavorite(Long userId, Long productId) {
        return favoriteRepository.existsByUserIdAndProductId(userId, productId);
    }

    private void validatePaginationParams(int page, int limit) {
        if (page < 0) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "페이지 번호는 0 이상이어야 합니다.");
        }
        if (limit <= 0) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "페이지 크기는 1 이상이어야 합니다.");
        }
        if (limit > MAX_LIMIT) {
            throw new ApiException(ErrorCode.BAD_REQUEST, 
                String.format("페이지 크기는 %d를 초과할 수 없습니다.", MAX_LIMIT));
        }
    }
}
