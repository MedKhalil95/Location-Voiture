from PIL import Image, ImageDraw
import os

def create_default_car_image():
    """Create a default car image if it doesn't exist"""
    os.makedirs('static/images', exist_ok=True)
    
    default_image_path = 'static/images/default-car.jpg'
    
    if not os.path.exists(default_image_path):
        try:
            # Create a simple 600x400 image
            img = Image.new('RGB', (600, 400), color=(240, 240, 240))
            draw = ImageDraw.Draw(img)
            
            # Draw a simple car outline
            draw.rectangle([100, 150, 500, 250], outline=(100, 100, 100), width=3)
            draw.ellipse([130, 220, 200, 290], outline=(100, 100, 100), width=3, fill=(200, 200, 200))
            draw.ellipse([400, 220, 470, 290], outline=(100, 100, 100), width=3, fill=(200, 200, 200))
            
            img.save(default_image_path)
            print("✅ Created default car image")
        except Exception as e:
            print(f"⚠️ Could not create default image: {e}")
            # Create empty file as fallback
            with open(default_image_path, 'wb') as f:
                pass
    else:
        print("✅ Default car image already exists")

if __name__ == '__main__':
    create_default_car_image()