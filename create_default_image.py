from PIL import Image, ImageDraw, ImageFont
import os

# Create a simple default car image
def create_default_car_image():
    # Create directory if it doesn't exist
    os.makedirs('static/images', exist_ok=True)
    
    # Create a simple 600x400 image
    img = Image.new('RGB', (600, 400), color=(240, 240, 240))
    draw = ImageDraw.Draw(img)
    
    # Draw a simple car outline
    # Car body
    draw.rectangle([100, 150, 500, 250], outline=(100, 100, 100), width=3)
    # Wheels
    draw.ellipse([130, 220, 200, 290], outline=(100, 100, 100), width=3, fill=(200, 200, 200))
    draw.ellipse([400, 220, 470, 290], outline=(100, 100, 100), width=3, fill=(200, 200, 200))
    # Text
    try:
        font = ImageFont.truetype("arial.ttf", 40)
    except:
        font = ImageFont.load_default()
    
    draw.text((200, 50), "Car Image", fill=(150, 150, 150), font=font)
    draw.text((180, 300), "Not Available", fill=(200, 100, 100), font=font)
    
    img.save('static/images/default-car.jpg')
    print("✅ Created default car image")

if __name__ == '__main__':
    create_default_car_image()