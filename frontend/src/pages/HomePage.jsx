import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const reviews = [
  {
    image: '/cust1.jpeg',
    name: 'Amit Brijesh',
    location: 'Mumbai',
    stars: 5,
    text: 'A great way to learn from our ancient practices. Mudgar– a hand held club for upper body fitness and great for shoulder swings. Recently purchased from Mudgar club, this Mudgar can be used for men as well as women. The quality of the wood is exemplary and sturdy. Totally satisfied with Mudgar club. Eagerly waiting for the classes. Keep swinging',
  },
  {
    image: '/cust2.jpeg',
    name: 'Rahul Sharma',
    location: 'Delhi',
    stars: 5,
    text: 'Absolutely love the craftsmanship. The wood quality is top notch and the weight feels perfect for training. This is a product rooted in tradition and it shows in every detail. Highly recommend Mudgarvale to anyone serious about fitness.',
  },
  {
    image: '/cust3.jpeg',
    name: 'Arjun Menon',
    location: 'Bangalore',
    stars: 5,
    text: 'I was skeptical at first but after using the Mudgar for a month I can feel a huge difference in my shoulder and core strength. Beautiful product, great packaging, and fast delivery. Will definitely buy again.',
  },
]

const HomePage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const navigate = useNavigate();
  const [current, setCurrent] = useState(0);
  const videoRef = useRef(null);
  const [posterImage, setPosterImage] = useState('/bg5.png');

  // Handle poster image based on screen size
  useEffect(() => {
    const updatePoster = () => {
      setPosterImage(window.innerWidth >= 800 ? '/bg4.png' : '/bg5.png');
    };
    updatePoster();
    window.addEventListener('resize', updatePoster);
    return () => window.removeEventListener('resize', updatePoster);
  }, []);

  // Handle video loop
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      if (video.currentTime >= 29) {
        video.currentTime = 0;
        video.play();
      }
    };

    video.addEventListener('timeupdate', handleTimeUpdate);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, []);

  const prev = () => setCurrent((c) => (c - 1 + reviews.length) % reviews.length);
  const next = () => setCurrent((c) => (c + 1) % reviews.length);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % reviews.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const review = reviews[current];

  const handleProductClick = (category) => {
    navigate(`/products?category=${category}`);
  };

  return (

    <div style={{ backgroundColor: '#F5EDE0' }}>
      {/* Section 1 - Video Hero */}
      <div className="lg:w-[85vw]" style={{ position: 'relative', width: '100%', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', overflow: 'hidden' }}>
        <video
          ref={videoRef}
          className="sm:object-[50%_20%] md:object-[50%_20%] lg:object-[50%_10%]"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover'
          }}
          preload="metadata"
          poster={posterImage}
          autoPlay
          muted
          playsInline
        >
          <source src="/homevid2.mp4" type="video/mp4" />
        </video>
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.15)' }}></div>
        <div style={{ position: 'relative', zIndex: 2, padding: '0 1rem', maxWidth: '90%', width: '100%', margin: '0 auto' }}>
          <h1 style={{ fontSize: 'clamp(1.5rem, 6vw, 3.5rem)', fontWeight: 'bold', color: 'white', lineHeight: 1.3, marginBottom: '1.5rem', padding: '0 0.5rem', textShadow: '0 2px 4px rgba(0,0,0,0.3)' }}>
            ELEVATE YOUR FITNESS JOURNEY<br />WITH Mudgarvale
          </h1>
          <button
            onClick={() => navigate('/products')}
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.25)', color: 'white', fontWeight: 'bold', padding: '0.8rem 2rem', borderRadius: '9999px', border: '1px solid rgba(255, 255, 255, 0.6)', cursor: 'pointer', fontSize: 'clamp(0.9rem, 4vw, 1.125rem)', transition: 'all 0.3s ease', backdropFilter: 'blur(8px)' }}
          >
            SHOP NOW →
          </button>
        </div>
      </div>

      {/* Section 2 - Welcome */}
      <div className="relative w-full flex flex-col items-center justify-center text-center px-4 sm:px-6 overflow-hidden min-h-[60vh] sm:min-h-screen" style={{ backgroundColor: '#F5EDE0' }}>
        <img src="/bg1.svg" alt="" className="absolute inset-10 w-full h-full object-contain pointer-events-none" style={{ opacity: 1 }} />
        <div className="absolute inset-0 bg-gray-400/15 pointer-events-none"></div>

        <div className="relative z-10 max-w-[1000px] mx-auto px-4 py-8 sm:py-0">
          <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-3" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
            Welcome to Mudgarvale
          </h1>
          <p className="text-base sm:text-2xl md:text-3xl lg:text-4xl font-medium tracking-wide mb-3 sm:mb-10 md:mb-15" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
            From Tradition To Transformation
          </p>
          <p className="text-xs sm:text-lg md:text-xl lg:text-2xl leading-relaxed mb-6 sm:mb-10 max-w-4xl mx-auto" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
            Mudgarvale is about real strength and raw movement—no gimmicks, just solid wooden tools made to challenge you. Wonder where it all began?
          </p>
          <button
            onClick={() => navigate('/about')}
            className="px-4 sm:px-8 md:px-12 py-2.5 sm:py-4 rounded-full text-white text-xs sm:text-lg md:text-xl tracking-widest uppercase transition-all duration-300 hover:opacity-90" style={{ backgroundColor: '#3B1408' }}
          >
            Step Into Our Story
          </button>
        </div>
      </div>

      {/* Section 3 - Bestseller Products */}
      <div className="shadow-[0_20px_30px_rgba(0,0,0,0.2)] w-full py-12 sm:py-16 px-4 overflow-hidden" style={{ backgroundColor: '#F5EDE0' }}>
        <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-semibold text-center mb-8 sm:mb-12 md:mb-15" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
          Bestseller Products
        </h2>

        {/* Infinite Scroll Container */}
        <div className="relative w-full overflow-hidden">
          <div
            className="flex gap-4 sm:gap-6 md:gap-8 lg:gap-10 animate-infinite-scroll"
            style={{
              width: 'max-content',
              animation: 'scroll 25s linear infinite'
            }}
          >
            {/* First set of products */}
            <div
              onClick={() => handleProductClick('senaboard')}
              className="flex flex-col w-[280px] sm:w-[280px] md:w-[320px] lg:w-[380px] xl:w-[420px] flex-shrink-0 cursor-pointer group"
            >
              <div className="rounded-2xl overflow-hidden h-[40vh] sm:h-[45vh] md:h-[55vh] lg:h-[65vh]">
                <img src="/prod3.jpeg" alt="Sena Push-up Board" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              </div>
              <p className="text-center mt-3 sm:mt-4 md:mt-6 lg:mt-8 text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-medium group-hover:underline transition" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
                Sena Push-up Board
              </p>
            </div>

            <div
              onClick={() => handleProductClick('mudgar')}
              className="flex flex-col w-[280px] sm:w-[280px] md:w-[320px] lg:w-[380px] xl:w-[420px] flex-shrink-0 cursor-pointer group"
            >
              <div className="rounded-2xl overflow-hidden h-[40vh] sm:h-[45vh] md:h-[55vh] lg:h-[65vh]">
                <img src="/prod1.png" alt="Traditional Mudgar" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              </div>
              <p className="text-center mt-3 sm:mt-4 md:mt-6 lg:mt-8 text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-medium group-hover:underline transition" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
                Traditional Mudgar
              </p>
            </div>

            <div
              onClick={() => handleProductClick('gada')}
              className="flex flex-col w-[280px] sm:w-[280px] md:w-[320px] lg:w-[380px] xl:w-[420px] flex-shrink-0 cursor-pointer group"
            >
              <div className="rounded-2xl overflow-hidden h-[40vh] sm:h-[45vh] md:h-[55vh] lg:h-[65vh]">
                <img src="/prod2.png" alt="Indian Hanuman Gada" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              </div>
              <p className="text-center mt-3 sm:mt-4 md:mt-6 lg:mt-8 text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-medium group-hover:underline transition" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
                Indian Hanuman Gada
              </p>
            </div>

            <div
              onClick={() => handleProductClick('samtola')}
              className="flex flex-col w-[280px] sm:w-[280px] md:w-[320px] lg:w-[380px] xl:w-[420px] flex-shrink-0 cursor-pointer group"
            >
              <div className="rounded-2xl overflow-hidden h-[40vh] sm:h-[45vh] md:h-[55vh] lg:h-[65vh]">
                <img src="/prod4.png" alt="Indian Samtola" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              </div>
              <p className="text-center mt-3 sm:mt-4 md:mt-6 lg:mt-8 text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-medium group-hover:underline transition" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
                Indian Samtola
              </p>
            </div>

            {/* Duplicate set for seamless loop */}
            <div
              onClick={() => handleProductClick('senaboard')}
              className="flex flex-col w-[280px] sm:w-[280px] md:w-[320px] lg:w-[380px] xl:w-[420px] flex-shrink-0 cursor-pointer group"
            >
              <div className="rounded-2xl overflow-hidden h-[40vh] sm:h-[45vh] md:h-[55vh] lg:h-[65vh]">
                <img src="/prod3.jpeg" alt="Sena Push-up Board" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              </div>
              <p className="text-center mt-3 sm:mt-4 md:mt-6 lg:mt-8 text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-medium group-hover:underline transition" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
                Sena Push-up Board
              </p>
            </div>

            <div
              onClick={() => handleProductClick('mudgar')}
              className="flex flex-col w-[280px] sm:w-[280px] md:w-[320px] lg:w-[380px] xl:w-[420px] flex-shrink-0 cursor-pointer group"
            >
              <div className="rounded-2xl overflow-hidden h-[40vh] sm:h-[45vh] md:h-[55vh] lg:h-[65vh]">
                <img src="/prod1.png" alt="Traditional Mudgar" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              </div>
              <p className="text-center mt-3 sm:mt-4 md:mt-6 lg:mt-8 text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-medium group-hover:underline transition" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
                Traditional Mudgar
              </p>
            </div>

            <div
              onClick={() => handleProductClick('gada')}
              className="flex flex-col w-[280px] sm:w-[280px] md:w-[320px] lg:w-[380px] xl:w-[420px] flex-shrink-0 cursor-pointer group"
            >
              <div className="rounded-2xl overflow-hidden h-[40vh] sm:h-[45vh] md:h-[55vh] lg:h-[65vh]">
                <img src="/prod2.png" alt="Indian Hanuman Gada" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              </div>
              <p className="text-center mt-3 sm:mt-4 md:mt-6 lg:mt-8 text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-medium group-hover:underline transition" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
                Indian Hanuman Gada
              </p>
            </div>

            <div
              onClick={() => handleProductClick('samtola')}
              className="flex flex-col w-[280px] sm:w-[280px] md:w-[320px] lg:w-[380px] xl:w-[420px] flex-shrink-0 cursor-pointer group"
            >
              <div className="rounded-2xl overflow-hidden h-[40vh] sm:h-[45vh] md:h-[55vh] lg:h-[65vh]">
                <img src="/prod4.png" alt="Indian Samtola" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
              </div>
              <p className="text-center mt-3 sm:mt-4 md:mt-6 lg:mt-8 text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-medium group-hover:underline transition" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
                Indian Samtola
              </p>
            </div>
          </div>
        </div>

        {/* Pause on hover */}
        <style>{`
      @keyframes scroll {
        0% {
          transform: translateX(0);
        }
        100% {
          transform: translateX(-50%);
        }
      }
      
      .animate-infinite-scroll {
        animation: scroll 25s linear infinite;
      }
      
      .animate-infinite-scroll:hover {
        animation-play-state: paused;
      }
      
      /* Slower scroll on mobile for better readability */
      @media (max-width: 640px) {
        .animate-infinite-scroll {
          animation: scroll 35s linear infinite;
        }
      }
    `}</style>
      </div>

      {/* Section 4 */}
      <div className='h-[1px] bg-gray-800'></div>
      <div className="relative w-full h-[30vh] sm:h-[35vh] md:h-[40vh] lg:h-[45vh] overflow-hidden flex items-end justify-center pb-4 sm:pb-6 md:pb-8" style={{ backgroundColor: '#F5EDE0' }}>
        <img
          src="/bg2.webp"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-top opacity-80 pointer-events-none"
        />
        <div className="relative z-10 flex items-center justify-center w-full px-4 sm:px-6 md:px-8 gap-2 sm:gap-3 md:gap-4">
          <div className="flex-1 h-[1.5px]" style={{ backgroundColor: '#3B1408' }} />
          <p className="text-sm sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-semibold text-center whitespace-normal sm:whitespace-nowrap px-2" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
            Built by Hand. Backed by Tradition
          </p>
          <div className="flex-1 h-[1.5px]" style={{ backgroundColor: '#3B1408' }} />
        </div>
      </div>

      {/* Section 5 - Left */}
      <div className="relative w-full min-h-[50vh] sm:min-h-[60vh] flex flex-col md:flex-row items-center justify-start px-4 sm:px-6 md:px-8 lg:px-16 overflow-hidden py-6 sm:py-12 md:py-0" style={{ backgroundColor: '#F5EDE0' }}>
        <div className="flex-shrink-0 w-[140px] sm:w-[180px] md:w-[200px] lg:w-[260px] mb-4 md:mb-0">
          <img src="/sam1.webp" alt="Wood logs" className="w-full h-auto object-contain" />
        </div>
        <div className="relative flex items-center justify-center md:ml-4 lg:ml-8 xl:ml-16 w-[300px] sm:w-[380px] md:w-[500px] lg:w-[600px] h-[240px] sm:h-[320px] md:h-[400px] lg:h-[500px]">
          <img src="/bg3.png" alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none" />
          <div className="relative z-10 w-full h-full flex flex-col justify-center px-6 sm:px-10 md:px-14 lg:px-16 py-3 sm:py-6 md:py-10">
            <div className="max-w-[200px] sm:max-w-[240px] md:max-w-[320px] lg:max-w-[380px]">
              <div className="flex items-start gap-0.5 sm:gap-1 ml-12 md:ml-17 mb-0 sm:mb-2 md:mb-3">
                <span className="text-2xl sm:text-4xl md:text-6xl lg:text-7xl font-bold leading-none" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>1</span>
                <h2 className="text-[10px] sm:text-base md:text-2xl lg:text-3xl font-semibold leading-snug mt-0 sm:mt-1 md:mt-3" style={{ color: '#1a1a1a', fontFamily: 'Georgia, serif' }}>
                  It Starts with Premium Wood
                </h2>
              </div>
              <p className="text-[9px] sm:text-sm md:text-base leading-relaxed ml-12 md:ml-18" style={{ color: '#2a2a2a', fontFamily: 'Georgia, serif' }}>
                We handpick A-Grade Desi Red Babul wood—dense, durable, and perfect for strength training. No shortcuts, just the best wood we can find.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 6 - Right */}
      <div className="relative w-full min-h-[50vh] sm:min-h-[60vh] flex flex-col md:flex-row items-center justify-end px-4 sm:px-6 md:px-8 lg:px-16 overflow-hidden py-6 sm:py-12 md:py-0" style={{ backgroundColor: '#F5EDE0' }}>
        <div className="relative flex items-center justify-center md:mr-4 lg:mr-8 xl:mr-16 w-[300px] sm:w-[380px] md:w-[500px] lg:w-[600px] h-[240px] sm:h-[320px] md:h-[400px] lg:h-[500px] order-2 md:order-1">
          <img src="/bg3.png" alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none" />
          <div className="relative z-10 w-full h-full flex flex-col justify-center px-6 sm:px-10 md:px-14 lg:px-16 py-3 sm:py-6 md:py-10">
            <div className="max-w-[200px] sm:max-w-[240px] md:max-w-[320px] lg:max-w-[380px]">
              <div className="flex items-start gap-0.5 sm:gap-1 ml-12 md:ml-17 mb-0 sm:mb-2 md:mb-3">
                <span className="text-2xl sm:text-4xl md:text-6xl lg:text-7xl font-bold leading-none" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>2</span>
                <h2 className="text-[10px] sm:text-base md:text-2xl lg:text-3xl font-semibold leading-snug mt-0 sm:mt-1 md:mt-3" style={{ color: '#1a1a1a', fontFamily: 'Georgia, serif' }}>
                  Shaped with Precision
                </h2>
              </div>
              <p className="text-[9px] sm:text-sm md:text-base leading-relaxed ml-12 md:ml-18" style={{ color: '#2a2a2a', fontFamily: 'Georgia, serif' }}>
                Each piece is turned on a lathe by skilled hands to achieve the perfect shape, balance, and proportions—no CNC, just craftsmanship.
              </p>
            </div>
          </div>
        </div>
        <div className="flex-shrink-0 w-[140px] sm:w-[180px] md:w-[200px] lg:w-[260px] mb-4 md:mb-0 order-1 md:order-2">
          <img src="/sam2.webp" alt="Craftsman at lathe" className="w-full h-auto object-contain" />
        </div>
      </div>

      {/* Section 7 - Left */}
      <div className="relative w-full min-h-[50vh] sm:min-h-[60vh] flex flex-col md:flex-row items-center justify-start px-4 sm:px-6 md:px-8 lg:px-16 overflow-hidden py-6 sm:py-12 md:py-0" style={{ backgroundColor: '#F5EDE0' }}>
        <div className="flex-shrink-0 w-[140px] sm:w-[180px] md:w-[200px] lg:w-[260px] mb-4 md:mb-0">
          <img src="/sam3.webp" alt="Wood logs" className="w-full h-auto object-contain" />
        </div>
        <div className="relative flex items-center justify-center md:ml-4 lg:ml-8 xl:ml-16 w-[300px] sm:w-[380px] md:w-[500px] lg:w-[600px] h-[240px] sm:h-[320px] md:h-[400px] lg:h-[500px]">
          <img src="/bg3.png" alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none" />
          <div className="relative z-10 w-full h-full flex flex-col justify-center px-6 sm:px-10 md:px-14 lg:px-16 py-3 sm:py-6 md:py-10">
            <div className="max-w-[200px] sm:max-w-[240px] md:max-w-[320px] lg:max-w-[380px]">
              <div className="flex items-start gap-0.5 sm:gap-1 ml-12 md:ml-17 mb-0 sm:mb-2 md:mb-3">
                <span className="text-2xl sm:text-4xl md:text-6xl lg:text-7xl font-bold leading-none" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>3</span>
                <h2 className="text-[10px] sm:text-base md:text-2xl lg:text-3xl font-semibold leading-snug mt-0 sm:mt-1 md:mt-3" style={{ color: '#1a1a1a', fontFamily: 'Georgia, serif' }}>
                  Finished by Hand
                </h2>
              </div>
              <p className="text-[9px] sm:text-sm md:text-base leading-relaxed ml-12 md:ml-18" style={{ color: '#2a2a2a', fontFamily: 'Georgia, serif' }}>
                After shaping, every product is hand-sanded, oiled, and polished to bring out the natural grain and ensure a smooth, durable finish.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 8 - Right */}
      <div className="relative w-full min-h-[50vh] sm:min-h-[60vh] flex flex-col md:flex-row items-center justify-end px-4 sm:px-6 md:px-8 lg:px-16 overflow-hidden py-6 sm:py-12 md:py-0" style={{ backgroundColor: '#F5EDE0' }}>
        <div className="relative flex items-center justify-center md:mr-4 lg:mr-8 xl:mr-16 w-[300px] sm:w-[380px] md:w-[500px] lg:w-[600px] h-[240px] sm:h-[320px] md:h-[400px] lg:h-[500px] order-2 md:order-1">
          <img src="/bg3.png" alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none" />
          <div className="relative z-10 w-full h-full flex flex-col justify-center px-6 sm:px-10 md:px-14 lg:px-16 py-3 sm:py-6 md:py-10">
            <div className="max-w-[200px] sm:max-w-[240px] md:max-w-[320px] lg:max-w-[380px]">
              <div className="flex items-start gap-0.5 sm:gap-1 ml-12 md:ml-17 mb-0 sm:mb-2 md:mb-3">
                <span className="text-2xl sm:text-4xl md:text-6xl lg:text-7xl font-bold leading-none" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>4</span>
                <h2 className="text-[10px] sm:text-base md:text-2xl lg:text-3xl font-semibold leading-snug mt-0 sm:mt-1 md:mt-3" style={{ color: '#1a1a1a', fontFamily: 'Georgia, serif' }}>
                  Packed with Care
                </h2>
              </div>
              <p className="text-[9px] sm:text-sm md:text-base leading-relaxed ml-12 md:ml-18" style={{ color: '#2a2a2a', fontFamily: 'Georgia, serif' }}>
                Before dispatch, every item is quality-checked, hand-oiled once more, and securely packed to travel safely to your home or gym.
              </p>
            </div>
          </div>
        </div>
        <div className="flex-shrink-0 w-[140px] sm:w-[180px] md:w-[200px] lg:w-[260px] mb-4 md:mb-0 order-1 md:order-2">
          <img src="/sam4.webp" alt="Craftsman at lathe" className="w-full h-auto object-contain" />
        </div>
      </div>

      {/* Customer Video Reviews Section */}
     <section className="py-12 sm:py-20 px-4 sm:px-6 md:px-20 bg-gradient-to-b from-[#ede2d3] to-[#f3eadf]">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-8 sm:mb-12">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] flex items-center justify-center text-lg sm:text-2xl shadow-lg flex-shrink-0">
                📹
              </div>
              <div>
                <h2 className="font-serif text-xl sm:text-3xl md:text-4xl text-[#3a1f0f]">Customer Video Reviews</h2>
                <p className="text-xs sm:text-base text-[#6b4b3a]">Watch real customers sharing their experience</p>
              </div>
            </div>

            {/* View More Button */}
            <button
              onClick={() => window.location.href = '/review'}
              className="group px-4 sm:px-6 py-2 sm:py-2.5 rounded-full font-semibold text-xs sm:text-sm transition-all duration-300 hover:-translate-y-1 shadow-lg hover:shadow-xl inline-flex items-center gap-1 sm:gap-2 whitespace-nowrap"
              style={{ background: '#5C3A21', color: '#f3eadf' }}
            >
              View More Reviews
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-8">
            {/* Video 1 */}
            <a
              href="https://www.instagram.com/reel/DaAxreZJgr7/"
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-2"
              style={{ background: '#fff' }}
            >
              <div className="relative aspect-[9/16] overflow-hidden">
                <iframe
                  src="https://www.instagram.com/reel/DaAxreZJgr7/embed"
                  className="absolute inset-0 w-full h-full"
                  frameBorder="0"
                  scrolling="no"
                  allowFullScreen
                  loading="lazy"
                />

                <div className="absolute top-0 left-0 right-0 h-10 sm:h-12 bg-gradient-to-r from-[#1a1a1a] to-[#2d2d2d] border-b border-amber-500/30 z-10"></div>

                <div className="absolute top-0 left-0 right-0 h-10 sm:h-12 flex items-center justify-center z-20">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] flex items-center justify-center">
                      <span className="text-white text-[8px] sm:text-[10px]">▶</span>
                    </div>
                    <span className="text-white text-[10px] sm:text-xs font-semibold tracking-wide">MUDGARVALE</span>
                  </div>
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] flex items-center justify-center transition-all duration-300 group-hover:scale-110 shadow-lg">
                    <span className="text-white text-xl sm:text-2xl ml-1">▶</span>
                  </div>
                </div>
                <div className="absolute top-3 right-3 sm:top-4 sm:right-4 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-[8px] sm:text-xs font-semibold bg-gradient-to-r from-[#f58529] to-[#dd2a7b] text-white shadow-md z-30">
                  Reel
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 bg-gradient-to-t from-black/80 to-transparent">
                  <p className="text-white text-[10px] sm:text-sm font-medium">Customer Testimonial</p>
                  <p className="text-white/70 text-[8px] sm:text-xs">Real Strength. Real Stories.</p>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 bg-gradient-to-t from-black/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                  <p className="text-white text-[10px] sm:text-sm">Watch full video →</p>
                </div>
              </div>
            </a>

            {/* Video 2 */}
            <a
              href="https://www.instagram.com/reel/Df2JKLjxkHu/"
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-2"
              style={{ background: '#fff' }}
            >
              <div className="relative aspect-[9/16] overflow-hidden">
                <iframe
                  src="https://www.instagram.com/reel/Df2JKLjxkHu/embed"
                  className="absolute inset-0 w-full h-full"
                  frameBorder="0"
                  scrolling="no"
                  allowFullScreen
                  loading="lazy"
                />

                <div className="absolute top-0 left-0 right-0 h-10 sm:h-12 bg-gradient-to-r from-[#1a1a1a] to-[#2d2d2d] border-b border-amber-500/30 z-10"></div>

                <div className="absolute top-0 left-0 right-0 h-10 sm:h-12 flex items-center justify-center z-20">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] flex items-center justify-center">
                      <span className="text-white text-[8px] sm:text-[10px]">▶</span>
                    </div>
                    <span className="text-white text-[10px] sm:text-xs font-semibold tracking-wide">MUDGARVALE</span>
                  </div>
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] flex items-center justify-center transition-all duration-300 group-hover:scale-110 shadow-lg">
                    <span className="text-white text-xl sm:text-2xl ml-1">▶</span>
                  </div>
                </div>
                <div className="absolute top-3 right-3 sm:top-4 sm:right-4 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-[8px] sm:text-xs font-semibold bg-gradient-to-r from-[#f58529] to-[#dd2a7b] text-white shadow-md z-30">
                  Reel
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 bg-gradient-to-t from-black/80 to-transparent">
                  <p className="text-white text-[10px] sm:text-sm font-medium">Happy Customer</p>
                  <p className="text-white/70 text-[8px] sm:text-xs">Real Strength. Real Stories.</p>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 bg-gradient-to-t from-black/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                  <p className="text-white text-[10px] sm:text-sm">Watch full video →</p>
                </div>
              </div>
            </a>

            {/* Video 3 */}
            <a
              href="https://www.instagram.com/reel/DfXDCVdhvjr/"
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-2"
              style={{ background: '#fff' }}
            >
              <div className="relative aspect-[9/16] overflow-hidden">
                <iframe
                  src="https://www.instagram.com/reel/DfXDCVdhvjr/embed"
                  className="absolute inset-0 w-full h-full"
                  frameBorder="0"
                  scrolling="no"
                  allowFullScreen
                  loading="lazy"
                />

                <div className="absolute top-0 left-0 right-0 h-10 sm:h-12 bg-gradient-to-r from-[#1a1a1a] to-[#2d2d2d] border-b border-amber-500/30 z-10"></div>

                <div className="absolute top-0 left-0 right-0 h-10 sm:h-12 flex items-center justify-center z-20">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] flex items-center justify-center">
                      <span className="text-white text-[8px] sm:text-[10px]">▶</span>
                    </div>
                    <span className="text-white text-[10px] sm:text-xs font-semibold tracking-wide">MUDGARVALE</span>
                  </div>
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] flex items-center justify-center transition-all duration-300 group-hover:scale-110 shadow-lg">
                    <span className="text-white text-xl sm:text-2xl ml-1">▶</span>
                  </div>
                </div>
                <div className="absolute top-3 right-3 sm:top-4 sm:right-4 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-[8px] sm:text-xs font-semibold bg-gradient-to-r from-[#f58529] to-[#dd2a7b] text-white shadow-md z-30">
                  Reel
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 bg-gradient-to-t from-black/80 to-transparent">
                  <p className="text-white text-[10px] sm:text-sm font-medium">Happy Customer</p>
                  <p className="text-white/70 text-[8px] sm:text-xs">Real Strength. Real Stories.</p>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 bg-gradient-to-t from-black/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                  <p className="text-white text-[10px] sm:text-sm">Watch full video →</p>
                </div>
              </div>
            </a>

            {/* Video 4 */}
            <a
              href="https://www.instagram.com/reel/De1yaxwiDx8/"
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-2"
              style={{ background: '#fff' }}
            >
              <div className="relative aspect-[9/16] overflow-hidden">
                <iframe
                  src="https://www.instagram.com/reel/De1yaxwiDx8/embed"
                  className="absolute inset-0 w-full h-full"
                  frameBorder="0"
                  scrolling="no"
                  allowFullScreen
                  loading="lazy"
                />

                <div className="absolute top-0 left-0 right-0 h-10 sm:h-12 bg-gradient-to-r from-[#1a1a1a] to-[#2d2d2d] border-b border-amber-500/30 z-10"></div>

                <div className="absolute top-0 left-0 right-0 h-10 sm:h-12 flex items-center justify-center z-20">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] flex items-center justify-center">
                      <span className="text-white text-[8px] sm:text-[10px]">▶</span>
                    </div>
                    <span className="text-white text-[10px] sm:text-xs font-semibold tracking-wide">MUDGARVALE</span>
                  </div>
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#f58529] via-[#dd2a7b] to-[#8134af] flex items-center justify-center transition-all duration-300 group-hover:scale-110 shadow-lg">
                    <span className="text-white text-xl sm:text-2xl ml-1">▶</span>
                  </div>
                </div>
                <div className="absolute top-3 right-3 sm:top-4 sm:right-4 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full text-[8px] sm:text-xs font-semibold bg-gradient-to-r from-[#f58529] to-[#dd2a7b] text-white shadow-md z-30">
                  Reel
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 bg-gradient-to-t from-black/80 to-transparent">
                  <p className="text-white text-[10px] sm:text-sm font-medium">Happy Customer</p>
                  <p className="text-white/70 text-[8px] sm:text-xs">Real Strength. Real Results.</p>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-4 bg-gradient-to-t from-black/80 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                  <p className="text-white text-[10px] sm:text-sm">Watch full video →</p>
                </div>
              </div>
            </a>
          </div>
        </div>
      </section>

      {/* Section 9 - With Crossfade Animation */}
      <div className="w-full min-h-[80vh] flex flex-col items-center justify-center py-12 px-4 sm:px-6 md:px-8 lg:px-16" style={{ backgroundColor: '#F5EDE0' }}>
        <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-6 sm:mb-8 md:mb-10 text-center" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
          We've Got Some Compliments
        </h2>

        <div className="flex flex-col md:flex-row w-full max-w-5xl rounded-2xl overflow-hidden mx-4 relative" style={{ backgroundColor: '#EDD9C0' }}>
          {/* Customer Image with crossfade */}
          <div className="w-full md:w-[300px] lg:w-[420px] flex-shrink-0 relative overflow-hidden">
            {reviews.map((r, idx) => (
              <img
                key={`img-${idx}`}
                src={r.image}
                alt={r.name}
                className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ease-in-out ${idx === current ? 'opacity-100 scale-100' : 'opacity-0 scale-110'
                  }`}
                style={{ minHeight: '300px', maxHeight: '520px' }}
              />
            ))}
            {/* Placeholder to maintain height */}
            <img src={review.image} alt="" className="w-full h-full object-cover opacity-0" style={{ minHeight: '300px', maxHeight: '520px' }} />
          </div>

          {/* Review Content with crossfade */}
          <div className="flex flex-col justify-center px-6 sm:px-8 md:px-10 py-8 md:py-12 flex-1 relative min-h-[400px]">
            {reviews.map((r, idx) => (
              <div
                key={`content-${idx}`}
                className={`absolute inset-0 px-6 sm:px-8 md:px-10 py-8 md:py-12 transition-all duration-500 ease-in-out ${idx === current ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10 pointer-events-none'
                  }`}
              >
                <h3 className="text-lg md:text-xl font-semibold mb-1" style={{ color: '#3B1408', fontFamily: 'Georgia, serif' }}>
                  {r.name}
                </h3>
                <p className="text-xs md:text-sm mb-2" style={{ color: '#A0522D' }}>{r.location}</p>
                <div className="flex gap-1 mb-4 md:mb-6">
                  {Array.from({ length: r.stars }).map((_, i) => (
                    <span key={i} className="text-yellow-500 text-base md:text-xl">★</span>
                  ))}
                </div>
                <p className="text-xs sm:text-sm md:text-base leading-relaxed mb-6 md:mb-8 lg:mb-10" style={{ color: '#2a2a2a', fontFamily: 'Georgia, serif' }}>
                  {r.text}
                </p>
              </div>
            ))}

            {/* Navigation arrows - fixed position */}
            <div className="absolute bottom-8 left-6 sm:left-8 md:left-10 flex gap-4 z-10">
              <button
                onClick={prev}
                className="w-8 h-8 md:w-9 md:h-9 flex items-center justify-center rounded-full border text-base md:text-lg transition hover:bg-white/40 hover:scale-110"
                style={{ borderColor: '#3B1408', color: '#3B1408' }}
              >
                ‹
              </button>
              <button
                onClick={next}
                className="w-8 h-8 md:w-9 md:h-9 flex items-center justify-center rounded-full border text-base md:text-lg transition hover:bg-white/40 hover:scale-110"
                style={{ borderColor: '#3B1408', color: '#3B1408' }}
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}

export default HomePage