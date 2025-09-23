import json
import os
import glob
from pathlib import Path

def convert_json_structure(data):
    """
    JSON 구조를 변환하는 함수
    기존 구조에서 불필요한 필드들을 제거하고 필요한 필드만 유지
    """
    # 새로운 meta 구조 생성
    new_meta = {
        "filename": data["meta"]["filename"],
        "id": data["meta"]["id"],
        "date": data["meta"]["date"],
        "house_type": data["meta"]["house_type"],
        "type": data["meta"]["type"],
        "name": data["meta"]["name"],
        "power_consumption": data["meta"]["power_consumption"],
        "brand": data["meta"]["brand"],
        "energy_efficiency": data["meta"]["energy_efficiency"],
        "temperature": data["meta"]["temperature"],
        "windchill": data["meta"]["windchill"],
        "humidity": data["meta"]["humidity"],
        "extra_appliances": data["meta"]["extra_appliances"],
        "members": data["meta"]["members"],
        "income": data["meta"]["income"]
    }
    
    # labels는 그대로 유지
    new_labels = data["labels"]
    
    # 새로운 구조 반환
    return {
        "meta": new_meta,
        "labels": new_labels
    }

def fix_json_syntax(json_content):
    """
    JSON 구문 오류를 수정하는 함수
    """
    # 일반적인 구문 오류들을 수정
    # 1. "income": false 뒤에 쉼표 누락
    json_content = json_content.replace('"income": false\n    "labels"', '"income": false,\n    "labels"')
    # 2. 기타 쉼표 누락 패턴들
    json_content = json_content.replace('}\n    "labels"', '},\n    "labels"')
    json_content = json_content.replace(']\n    "labels"', '],\n    "labels"')
    json_content = json_content.replace('"\n    "labels"', '",\n    "labels"')
    
    return json_content

def process_tl_folder(tl_folder_path, output_folder_path=None):
    """
    TL 폴더의 모든 JSON 파일을 변환하는 함수
    
    Args:
        tl_folder_path (str): TL 폴더의 경로
        output_folder_path (str): 변환된 파일을 저장할 폴더 경로 (None이면 원본 파일 덮어쓰기)
    """
    # TL 폴더 내의 모든 JSON 파일 찾기
    json_files = glob.glob(os.path.join(tl_folder_path, "**", "*.json"), recursive=True)
    
    print(f"총 {len(json_files)}개의 JSON 파일을 찾았습니다.")
    
    processed_count = 0
    error_count = 0
    
    for json_file in json_files:
        try:
            # JSON 파일 읽기
            with open(json_file, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # 구문 오류 수정 시도
            try:
                data = json.loads(content)
            except json.JSONDecodeError:
                # 구문 오류가 있으면 수정 시도
                fixed_content = fix_json_syntax(content)
                try:
                    data = json.loads(fixed_content)
                except json.JSONDecodeError as e:
                    print(f"JSON 구문 오류 수정 실패 - 파일: {json_file}, 오류: {str(e)}")
                    error_count += 1
                    continue
            
            # 구조 변환
            converted_data = convert_json_structure(data)
            
            # 출력 경로 결정
            if output_folder_path:
                # 상대 경로 계산
                rel_path = os.path.relpath(json_file, tl_folder_path)
                output_file = os.path.join(output_folder_path, rel_path)
                
                # 출력 디렉토리 생성
                os.makedirs(os.path.dirname(output_file), exist_ok=True)
            else:
                output_file = json_file
            
            # 변환된 데이터 저장
            with open(output_file, 'w', encoding='utf-8') as f:
                json.dump(converted_data, f, ensure_ascii=False, indent=4)
            
            processed_count += 1
            if processed_count % 100 == 0:
                print(f"진행 상황: {processed_count}/{len(json_files)} 파일 처리 완료")
                
        except Exception as e:
            error_count += 1
            print(f"오류 발생 - 파일: {json_file}, 오류: {str(e)}")
    
    print(f"\n변환 완료!")
    print(f"성공: {processed_count}개 파일")
    print(f"실패: {error_count}개 파일")

def main():
    # TL 폴더 경로 설정
    tl_folder_path = r"D:\129.전기 인프라 지능화를 위한 가전기기 전력 사용량 데이터\3.개방데이터\1.데이터\Validation\02.라벨링데이터\VL"
    
    # 출력 폴더 경로 (None이면 원본 파일 덮어쓰기)
    # 백업을 원한다면 다른 경로를 지정하세요
    # output_folder_path = None  # 원본 덮어쓰기
    output_folder_path = r"D:\val_converted_VL"  # 새 폴더에 저장
    
    # TL 폴더 존재 확인
    if not os.path.exists(tl_folder_path):
        print(f"TL 폴더를 찾을 수 없습니다: {tl_folder_path}")
        return
    
    print("JSON 파일 변환을 시작합니다...")
    print(f"TL 폴더: {tl_folder_path}")
    print(f"출력 폴더: {'원본 덮어쓰기' if output_folder_path is None else output_folder_path}")
    print("-" * 50)
    
    # 변환 실행
    process_tl_folder(tl_folder_path, output_folder_path)

if __name__ == "__main__":
    main()
