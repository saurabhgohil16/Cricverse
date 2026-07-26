import React, { useEffect, useRef, useState } from 'react';
import './ScrollAnimation.css';

interface ScrollAnimationProps {
  frameCount?: number;
  framePath?: string;
  framePrefix?: string;
  frameSuffix?: string;
  padLength?: number;
  scrollHeight?: string;
}

const ScrollAnimation: React.FC<ScrollAnimationProps> = ({ 
  frameCount = 219,
  framePath = '/frames/',
  framePrefix = 'frame_',
  frameSuffix = '.jpg',
  padLength = 5,
  scrollHeight = '500vh'
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [loaded, setLoaded] = useState(0);

  // Preload all images
  useEffect(() => {
    const loadedImages = [];
    
    for (let i = 1; i <= frameCount; i++) {
      const img = new Image();
      const paddedIndex = i.toString().padStart(padLength, '0');
      img.src = `${framePath}${framePrefix}${paddedIndex}${frameSuffix}`;
      
      img.onload = () => {
        setLoaded((prev) => prev + 1);
      };
      
      loadedImages.push(img);
    }
    setImages(loadedImages);
  }, [frameCount, framePath, framePrefix, frameSuffix, padLength]);

  // Handle scroll and drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const context = canvas.getContext('2d', { alpha: false });
    let animationFrameId: number;

    const drawImage = (img: HTMLImageElement) => {
      if (!img || !img.complete || !context) return;
      
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      
      // Calculate object-fit: cover equivalent
      const hRatio = canvasWidth / img.width;
      const vRatio = canvasHeight / img.height;
      const ratio = Math.max(hRatio, vRatio);
      
      const drawWidth = img.width * ratio;
      const drawHeight = img.height * ratio;
      
      const centerShift_x = (canvasWidth - drawWidth) / 2;
      const centerShift_y = (canvasHeight - drawHeight) / 2;
      
      context.clearRect(0, 0, canvasWidth, canvasHeight);
      context.drawImage(
        img,
        0, 0, img.width, img.height,
        centerShift_x, centerShift_y, drawWidth, drawHeight
      );
    };

    const updateCanvas = () => {
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const scrollPosition = window.scrollY;
      const containerTop = scrollPosition + rect.top;
      // Scrollable distance
      const containerHeight = rect.height - window.innerHeight;
      
      let scrollFraction = (scrollPosition - containerTop) / containerHeight;
      scrollFraction = Math.max(0, Math.min(1, scrollFraction));
      
      // Map scroll fraction to frame index
      const frameIndex = Math.min(
        frameCount - 1,
        Math.floor(scrollFraction * frameCount)
      );

      // requestAnimationFrame ensures smooth drawing on the next browser repaint
      animationFrameId = requestAnimationFrame(() => {
        if (images[frameIndex]) {
          drawImage(images[frameIndex]);
        }
      });
    };

    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      
      // CSS handles the visual size, keeping high DPI sharp
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      
      updateCanvas();
    };

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('scroll', updateCanvas, { passive: true });
    
    // Initial draw
    resizeCanvas();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('scroll', updateCanvas);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [loaded, frameCount, images]);

  return (
    <div 
      ref={containerRef} 
      className="scroll-animation-container"
      style={{ height: scrollHeight }}
    >
      <div className="scroll-animation-sticky">
        <canvas ref={canvasRef} className="scroll-animation-canvas" />
      </div>
    </div>
  );
};

export default ScrollAnimation;
