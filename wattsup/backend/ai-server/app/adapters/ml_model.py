# """
# 머신러닝 모델 관리 및 추론
# 모델 학습 후 수정
# """
# import pickle
# import numpy as np
# import pandas as pd
# from typing import Dict, List, Tuple, Any
# from sklearn.ensemble import RandomForestRegressor
# from sklearn.preprocessing import StandardScaler
# from sklearn.metrics import mean_squared_error, r2_score
# import logging
# from pathlib import Path
# from app.core.config import settings

# logger = logging.getLogger(__name__)

# class PowerPredictionModel:
#     """전력 예측 모델 클래스"""
    
#     def __init__(self):
#         self.model = None
#         self.scaler = StandardScaler()
#         self.feature_names = []
#         self.is_loaded = False
#         self.model_path = Path(settings.model_path) / settings.model_name
    
#     def load_model(self) -> bool:
#         """모델 로드"""
#         try:
#             if self.model_path.exists():
#                 with open(self.model_path, 'rb') as f:
#                     model_data = pickle.load(f)
#                     self.model = model_data['model']
#                     self.scaler = model_data['scaler']
#                     self.feature_names = model_data['feature_names']
#                 self.is_loaded = True
#                 logger.info(f"모델 로드 완료: {self.model_path}")
#                 return True
#             else:
#                 logger.warning(f"모델 파일을 찾을 수 없습니다: {self.model_path}")
#                 return False
#         except Exception as e:
#             logger.error(f"모델 로드 실패: {str(e)}")
#             return False
    
#     def create_dummy_model(self):
#         """더미 모델 생성 (개발용)"""
#         logger.info("더미 모델 생성 중...")
#         self.model = RandomForestRegressor(n_estimators=100, random_state=42)
#         self.feature_names = [
#             'active_power', 'voltage', 'current', 'power_factor',
#             'hour', 'day_of_week', 'month', 'temperature', 'humidity'
#         ]
        
#         # 더미 데이터로 학습
#         np.random.seed(42)
#         X_dummy = np.random.rand(1000, len(self.feature_names))
#         y_dummy = np.random.rand(1000) * 1000  # 0-1000W 범위
        
#         self.model.fit(X_dummy, y_dummy)
#         self.scaler.fit(X_dummy)
#         self.is_loaded = True
#         logger.info("더미 모델 생성 완료")
    
#     def predict(self, features: Dict[str, float]) -> Tuple[float, float, Dict[str, float]]:
#         """
#         전력 예측 수행
        
#         Args:
#             features: 입력 피쳐 딕셔너리
            
#         Returns:
#             (예측 전력, 예측 효율, 피쳐 중요도)
#         """
#         if not self.is_loaded:
#             raise ValueError("모델이 로드되지 않았습니다.")
        
#         # 피쳐 벡터 생성
#         feature_vector = np.array([features.get(name, 0.0) for name in self.feature_names]).reshape(1, -1)
        
#         # 정규화
#         feature_vector_scaled = self.scaler.transform(feature_vector)
        
#         # 예측
#         predicted_power = self.model.predict(feature_vector_scaled)[0]
        
#         # 효율 계산 (간단한 휴리스틱)
#         predicted_efficiency = min(100.0, max(0.0, 100.0 - (predicted_power / 10.0)))
        
#         # 피쳐 중요도
#         if hasattr(self.model, 'feature_importances_'):
#             feature_importance = dict(zip(self.feature_names, self.model.feature_importances_))
#         else:
#             feature_importance = {name: 1.0/len(self.feature_names) for name in self.feature_names}
        
#         return predicted_power, predicted_efficiency, feature_importance
    
#     def get_feature_importance(self) -> Dict[str, float]:
#         """피쳐 중요도 반환"""
#         if not self.is_loaded or not hasattr(self.model, 'feature_importances_'):
#             return {}
#         return dict(zip(self.feature_names, self.model.feature_importances_))

# class ProductRecommendationModel:
#     """제품 추천 모델 클래스"""
    
#     def __init__(self):
#         self.similarity_model = None
#         self.is_loaded = False
    
#     def load_model(self) -> bool:
#         """추천 모델 로드"""
#         # 실제 구현에서는 사전 학습된 추천 모델을 로드
#         self.is_loaded = True
#         return True
    
#     def find_similar_users(self, user_features: Dict[str, float], n_users: int = 10) -> List[str]:
#         """유사한 사용자 찾기"""
#         # 실제 구현에서는 벡터 검색을 수행
#         # 여기서는 더미 데이터 반환
#         return [f"user_{i}" for i in range(n_users)]
    
#     def filter_products(self, user_id: str, user_info: Dict, preferences: List[Dict], 
#                        products: List[Dict], n_products: int = 5) -> List[Dict]:
#         """사용자에게 적합한 제품 필터링"""
#         if not products:
#             return []
        
#         # 간단한 필터링 로직 (실제로는 더 복잡한 알고리즘 사용)
#         filtered_products = []
        
#         for product in products:
#             score = 0.0
            
#             # 가격 선호도 고려
#             if preferences:
#                 for pref in preferences:
#                     if pref['preference_type'] == 'price_range':
#                         # 가격 범위에 따른 점수 계산
#                         if 'low' in pref['preference_value'] and product['price'] < 500000:
#                             score += 0.3
#                         elif 'medium' in pref['preference_value'] and 500000 <= product['price'] < 1000000:
#                             score += 0.3
#                         elif 'high' in pref['preference_value'] and product['price'] >= 1000000:
#                             score += 0.3
            
#             # 브랜드 선호도 고려
#             for pref in preferences:
#                 if pref['preference_type'] == 'brand' and pref['preference_value'] == product['brand']:
#                     score += 0.2
            
#             # 카테고리 선호도 고려
#             for pref in preferences:
#                 if pref['preference_type'] == 'category' and pref['preference_value'] == product['category']:
#                     score += 0.2
            
#             # 기본 점수 (에너지 효율성)
#             score += product.get('energy_efficiency', 0) / 100.0 * 0.3
            
#             product['recommendation_score'] = score
#             filtered_products.append(product)
        
#         # 점수순으로 정렬하고 상위 n개 반환
#         filtered_products.sort(key=lambda x: x['recommendation_score'], reverse=True)
#         return filtered_products[:n_products]

# # 전역 모델 인스턴스들
# power_model = PowerPredictionModel()
# recommendation_model = ProductRecommendationModel()
