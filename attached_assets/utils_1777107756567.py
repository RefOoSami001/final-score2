"""
Utility functions for the Flask application
"""
import base64
import io
import logging
from PIL import Image
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
import requests

logger = logging.getLogger(__name__)

# Create a session with connection pooling and retry strategy
def create_session():
    """Create a requests session with connection pooling and retry strategy"""
    session = requests.Session()
    
    # Retry strategy
    retry_strategy = Retry(
        total=3,
        backoff_factor=1,
        status_forcelist=[429, 500, 502, 503, 504],
        allowed_methods=["POST", "GET"]
    )
    
    adapter = HTTPAdapter(
        max_retries=retry_strategy,
        pool_connections=10,
        pool_maxsize=20
    )
    
    session.mount("http://", adapter)
    session.mount("https://", adapter)
    
    return session

def optimize_image(img_bytes, max_size=(200, 200), quality=85):
    """
    Optimize image by resizing and compressing
    Returns: (base64_string, mime_type)
    """
    try:
        # Open image
        img = Image.open(io.BytesIO(img_bytes))
        
        # Convert to RGB if necessary (removes alpha channel)
        if img.mode in ('RGBA', 'LA', 'P'):
            background = Image.new('RGB', img.size, (255, 255, 255))
            if img.mode == 'P':
                img = img.convert('RGBA')
            background.paste(img, mask=img.split()[-1] if img.mode == 'RGBA' else None)
            img = background
        
        # Resize if too large
        img.thumbnail(max_size, Image.Resampling.LANCZOS)
        
        # Save to bytes
        output = io.BytesIO()
        img.save(output, format='JPEG', quality=quality, optimize=True)
        output.seek(0)
        
        # Convert to base64
        img_base64 = base64.b64encode(output.read()).decode('utf-8')
        
        return img_base64, 'image/jpeg'
    except Exception as e:
        logger.error(f"Error optimizing image: {str(e)}")
        # Fallback to original
        try:
            img_base64 = base64.b64encode(img_bytes).decode('utf-8')
            return img_base64, 'image/jpeg'
        except:
            return None, 'image/svg+xml'

def calculate_statistics(grades_by_year, percentages_by_year):
    """
    Calculate comprehensive statistics for student grades
    Returns: dict with statistics
    """
    stats = {
        'total_courses': 0,
        'total_years': 0,
        'overall_percentage': 0.0,
        'gpa': 0.0,
        'grade_distribution': {
            'excellent': 0,  # >= 85
            'very_good': 0,  # 75-84
            'good': 0,       # 65-74
            'pass': 0,       # 50-64
            'fail': 0        # < 50
        },
        'year_statistics': {},
        'best_subject': None,
        'worst_subject': None,
        'average_by_semester': {}
    }
    
    all_courses = []
    total_score_sum = 0
    total_max_sum = 0
    
    # Process each year
    for year, semesters in grades_by_year.items():
        year_courses = []
        year_total = 0
        year_max = 0
        
        for semester_name in ["first_semester", "second_semester"]:
            semester_courses = semesters.get(semester_name, [])
            stats['total_courses'] += len(semester_courses)
            
            for course in semester_courses:
                all_courses.append(course)
                year_courses.append(course)
                total_score_sum += float(course.get('total_score', 0))
                total_max_sum += float(course.get('max_score', 0))
                year_total += float(course.get('total_score', 0))
                year_max += float(course.get('max_score', 0))
                
                # Grade distribution
                pct = course.get('percentage', 0)
                if pct >= 85:
                    stats['grade_distribution']['excellent'] += 1
                elif pct >= 75:
                    stats['grade_distribution']['very_good'] += 1
                elif pct >= 65:
                    stats['grade_distribution']['good'] += 1
                elif pct >= 50:
                    stats['grade_distribution']['pass'] += 1
                else:
                    stats['grade_distribution']['fail'] += 1
            
            # Semester average
            if semester_courses:
                sem_total = sum(float(c.get('total_score', 0)) for c in semester_courses)
                sem_max = sum(float(c.get('max_score', 0)) for c in semester_courses)
                if sem_max > 0:
                    stats['average_by_semester'][f"{year}_{semester_name}"] = {
                        'percentage': (sem_total / sem_max) * 100,
                        'courses_count': len(semester_courses)
                    }
        
        # Year statistics
        if year_courses and year_max > 0:
            stats['year_statistics'][year] = {
                'percentage': (year_total / year_max) * 100,
                'courses_count': len(year_courses),
                'average': year_total / year_max if year_max > 0 else 0
            }
            stats['total_years'] += 1
    
    # Overall percentage
    if total_max_sum > 0:
        stats['overall_percentage'] = (total_score_sum / total_max_sum) * 100
    
    # Calculate GPA (4.0 scale)
    if all_courses:
        total_points = 0
        total_credits = 0
        for course in all_courses:
            pct = course.get('percentage', 0)
            # Convert percentage to GPA points
            if pct >= 90:
                points = 4.0
            elif pct >= 85:
                points = 3.7
            elif pct >= 80:
                points = 3.3
            elif pct >= 75:
                points = 3.0
            elif pct >= 70:
                points = 2.7
            elif pct >= 65:
                points = 2.3
            elif pct >= 60:
                points = 2.0
            elif pct >= 55:
                points = 1.7
            elif pct >= 50:
                points = 1.0
            else:
                points = 0.0
            
            # Assume each course is 3 credits (can be adjusted)
            credits = 3
            total_points += points * credits
            total_credits += credits
        
        if total_credits > 0:
            stats['gpa'] = total_points / total_credits
    
    # Find best and worst subjects
    if all_courses:
        best = max(all_courses, key=lambda x: x.get('percentage', 0))
        worst = min(all_courses, key=lambda x: x.get('percentage', 0))
        stats['best_subject'] = {
            'name': best.get('course_name', ''),
            'percentage': best.get('percentage', 0),
            'grade': best.get('grade', '')
        }
        stats['worst_subject'] = {
            'name': worst.get('course_name', ''),
            'percentage': worst.get('percentage', 0),
            'grade': worst.get('grade', '')
        }
    
    return stats
