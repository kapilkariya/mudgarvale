import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productAPI } from '../config/api';
import { useCart } from '../context/CartContext';

// ✅ Meta Pixel — safe wrapper (base pixel already loaded globally; do NOT call fbq('init'))
const trackMeta = (event, params) => {
  try {
    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      window.fbq('track', event, params);
    }
  } catch (err) {
    console.error(`[Meta] ${event} failed:`, err);
  }
};

// ✅ Products that require a minimum order quantity of 2
const MIN_QTY_PRODUCTS = ['Tar Sort Danda'];

const ProductDetails = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedWeight, setSelectedWeight] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [pincode, setPincode] = useState('');
  const [deliveryResult, setDeliveryResult] = useState(false);
  const [deliveryLoading, setDeliveryLoading] = useState(false);
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [deliveryError, setDeliveryError] = useState('');

  // ✅ Whether this product has a minimum order quantity
  const requiresMinQty = product && MIN_QTY_PRODUCTS.includes(product.name);
  const minQty = requiresMinQty ? 2 : 1;

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await productAPI.getById(id);

        if (response.success) {
          setProduct(response.data);
          // Auto-select first weight if available
          if (response.data.weights && response.data.weights.length > 0) {
            setSelectedWeight(response.data.weights[0]);
          }
          // Reset image index when product changes
          setCurrentImageIndex(0);

          // ✅ Meta ViewContent — once, after product data loads
          const firstWeight = response.data.weights?.[0];
          const viewPrice = firstWeight
            ? (response.data.pricePerWeight?.[firstWeight] || response.data.price || 0)
            : (response.data.price || 0);

          trackMeta('ViewContent', {
            content_ids: [String(response.data._id)],
            content_name: response.data.name,
            content_type: 'product',
            value: Number(viewPrice) || 0,
            currency: 'INR',
          });
        } else {
          throw new Error(response.message || 'Failed to fetch product');
        }
      } catch (err) {
        console.error('Error fetching product:', err);
        setError(err.message || 'Failed to load product. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  // ✅ Get all available images — primary + any extras in the images[] array
  const getProductImages = () => {
    if (!product) return [];
    const images = [];

    if (product.image) {
      images.push(product.image);
    }

    if (Array.isArray(product.images)) {
      for (const img of product.images) {
        if (img && !images.includes(img)) {
          images.push(img);
        }
      }
    }

    return images;
  };

  const getCurrentImage = () => {
    const images = getProductImages();
    return images[currentImageIndex] || product?.image || '';
  };

  const nextImage = () => {
    const images = getProductImages();
    if (images.length > 0) {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }
  };

  const prevImage = () => {
    const images = getProductImages();
    if (images.length > 0) {
      setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  const hasMultipleImages = () => getProductImages().length > 1;

  const getPrice = () => {
    if (!product || !selectedWeight) return 0;
    const priceMap = product.pricePerWeight || {};
    return priceMap[selectedWeight] || 0;
  };

  // ✅ Length for the currently selected weight (if defined)
  const getSelectedLength = () => {
    if (!product || !selectedWeight) return null;
    const map = product.lengthPerWeight || {};
    const val = map[selectedWeight];
    return val ? String(val) : null;
  };

  const getTotalPrice = () => getPrice() * quantity;

  const formatPrice = (price) => `Rs. ${price.toLocaleString('en-IN')}`;

  const handleAddToCart = () => {
    if (!product || !selectedWeight) return;

    setAddingToCart(true);

    const cartItem = {
      productId: product._id,
      name: product.name,
      image: product.image,
      selectedWeight: selectedWeight,
      price: getPrice(),
      quantity: quantity,
      category: product.category,
    };

    addToCart(cartItem);

    const totalValue = getPrice() * quantity;

    // ✅ Meta AddToCart — once per add action
    trackMeta('AddToCart', {
      content_ids: [String(product._id)],
      content_name: product.name,
      content_type: 'product',
      contents: [{ id: String(product._id), quantity: quantity }],
      value: Number(totalValue) || 0,
      currency: 'INR',
    });

    if (window.gtag) {
      window.gtag('event', 'conversion', {
        'send_to': 'AW-18205627094/ltUXCI6-7rgcENalj-lD',
        'value': totalValue,
        'currency': 'INR'
      });
      console.log('✅ Google Ads conversion tracked:', totalValue);
    }

    setTimeout(() => {
      setAddingToCart(false);
    }, 500);
  };

  const handleBuyNow = () => {
    handleAddToCart();
    navigate('/cart');
  };

  // ✅ Pincode check using free postalpincode.in API
  const handleCheckPincode = async () => {
    const pin = pincode.trim();

    // Reset previous state
    setDeliveryResult(false);
    setDeliveryLocation('');
    setDeliveryError('');

    // Validate: must be exactly 6 digits
    if (!/^\d{6}$/.test(pin)) {
      setDeliveryError('Please enter a valid 6-digit PIN code.');
      return;
    }

    setDeliveryLoading(true);

    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
      const data = await res.json();

      // API returns an array; first element holds status + PostOffice
      const result = Array.isArray(data) ? data[0] : null;

      if (
        !result ||
        result.Status !== 'Success' ||
        !Array.isArray(result.PostOffice) ||
        result.PostOffice.length === 0
      ) {
        setDeliveryError('Invalid PIN code or no delivery data found. Please check and try again.');
        return;
      }

      // Handle multiple post offices under the same PIN — use the first (all share same district/state)
      const first = result.PostOffice[0];
      const district = first.District || first.Block || first.Name || '';
      const state = first.State || '';

      if (!district || !state) {
        setDeliveryError('Could not determine delivery location for this PIN code.');
        return;
      }

      setDeliveryLocation(`${district}, ${state}`);
      setDeliveryResult(true);
    } catch (err) {
      console.error('Pincode check failed:', err);
      setDeliveryError('Something went wrong while checking. Please try again.');
    } finally {
      setDeliveryLoading(false);
    }
  };

  // ✅ WhatsApp order — opens chat with product name + link
  const handleOrderOnWhatsApp = () => {
    if (!product) return;

    const productLink = `${window.location.origin}/product/${product._id}`;

    let message = `Hi, I want to buy this product:\n\n`;
    message += `*${product.name}*\n`;
    message += `Link: ${productLink}`;

    const whatsappUrl = `https://wa.me/919327223973?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fdf6ec] pt-20 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#5C3A21]"></div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-[#fdf6ec] pt-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-100 text-red-800 p-6 rounded-xl text-center">
            <p className="text-lg font-medium mb-2">{error || 'Product not found'}</p>
            <button
              onClick={() => navigate('/products')}
              className="px-6 py-2 bg-[#5C3A21] text-white rounded-lg hover:bg-[#4a2e1a] transition"
            >
              Back to Products
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fdf6ec]">
      <div className="w-full" style={{ height: '75px', backgroundColor: '#5C3A21' }}></div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <div className="mb-6 text-sm text-gray-600">
          <span className="cursor-pointer hover:text-[#5C3A21]" onClick={() => navigate('/')}>Home</span>
          <span className="mx-2">/</span>
          <span className="cursor-pointer hover:text-[#5C3A21]" onClick={() => navigate('/products')}>Products</span>
          <span className="mx-2">/</span>
          <span className="text-[#5C3A21]">{product.name}</span>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Product Image Carousel */}
          <div className="relative bg-white rounded-2xl overflow-hidden shadow-sm group">
            <img
              src={`/products/${getCurrentImage()}.jpeg`}
              alt={`${product.name} - Image ${currentImageIndex + 1}`}
              className="w-full h-full object-cover min-h-[400px]"
            />

            {hasMultipleImages() && (
              <>
                <button
                  onClick={prevImage}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-[#5C3A21] w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition hover:scale-110 backdrop-blur-sm"
                  aria-label="Previous image"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <button
                  onClick={nextImage}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white text-[#5C3A21] w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition hover:scale-110 backdrop-blur-sm"
                  aria-label="Next image"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                  {getProductImages().map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentImageIndex(index)}
                      className={`w-2.5 h-2.5 rounded-full transition ${currentImageIndex === index
                        ? 'bg-[#5C3A21] w-6'
                        : 'bg-white/60 hover:bg-white/80'
                        }`}
                      aria-label={`Go to image ${index + 1}`}
                    />
                  ))}
                </div>

                <div className="absolute top-4 right-4 bg-black/60 text-white text-sm px-3 py-1 rounded-full backdrop-blur-sm">
                  {currentImageIndex + 1} / {getProductImages().length}
                </div>
              </>
            )}

            {!hasMultipleImages() && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
                <span className="bg-black/40 text-white text-xs px-3 py-1 rounded-full backdrop-blur-sm">
                  1 / 1
                </span>
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col">
            <span className="inline-block self-start px-3 py-1 bg-[#fdf6ec] text-[#5C3A21] text-sm rounded-full capitalize mb-3">
              {product.category}
            </span>

            <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-4" style={{ fontFamily: 'Georgia, serif' }}>
              {product.name}
            </h1>

            <div className="mb-6">
              <span className="text-3xl font-bold text-[#5C3A21]">
                {formatPrice(getTotalPrice())}
              </span>
              {quantity > 1 && (
                <span className="text-gray-500 ml-2">
                  ({formatPrice(getPrice())} × {quantity})
                </span>
              )}
            </div>

            <p className="text-gray-600 mb-6 leading-relaxed">
              {product.description}
            </p>

            {/* ✅ Minimum quantity notice */}
            {requiresMinQty && (
              <div className="mb-6 p-3 bg-amber-50 border-2 border-amber-400 rounded-lg">
                <p className="text-sm text-amber-800 font-semibold">
                  ℹ️ Minimum order quantity: {minQty}
                </p>
                <p className="text-xs text-amber-700 mt-1">
                  You need to buy at least {minQty} of this item to place an order.
                </p>
              </div>
            )}

            {/* Weight / Length Selection */}
            {product.category !== 'senaboard' && product.name !== 'Yoga Block (Brick) Set of 2' && (
              <div className="mb-6">
                <label className="block text-gray-700 font-medium mb-3">
                  Select {
                    product.category === 'sticks' || product.category === 'decor' ? 'Length'
                      : product.category === 'yoga' ? 'Thickness'
                        : 'Weight'
                  } *
                </label>
                <div className="flex flex-wrap gap-2">
                  {product.weights.map((weight) => {
                    const length = product.lengthPerWeight?.[weight];
                    return (
                      <button
                        key={weight}
                        onClick={() => setSelectedWeight(weight)}
                        className={`px-4 py-2 rounded-lg border-2 transition ${selectedWeight === weight
                          ? 'border-[#5C3A21] bg-[#5C3A21] text-white'
                          : 'border-gray-300 text-gray-700 hover:border-[#5C3A21]'
                          }`}
                      >
                        {weight} {
                          product.category === 'sticks' ? 'ft'
                            : product.category === 'decor' ? 'in'
                              : product.category === 'yoga' ? 'mm'
                                : 'kg'
                        }                        {length && (
                          <span className="block text-xs font-semibold opacity-90">
                            {length} {product.category === 'sticks' || product.category === 'decor' ? 'kg' : 'ft'}
                          </span>
                        )}
                        <span className="block text-xs opacity-80">
                          {formatPrice(product.pricePerWeight[weight] || 0)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

           {/* Quantity Selection */}
            <div className="mb-6">
              <label className="block text-gray-700 font-medium mb-3">Quantity</label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-10 h-10 rounded-lg border-2 border-gray-300 flex items-center justify-center hover:border-[#5C3A21] transition"
                >
                  -
                </button>
                <span className="w-12 text-center font-semibold text-lg">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-10 h-10 rounded-lg border-2 border-gray-300 flex items-center justify-center hover:border-[#5C3A21] transition"
                >
                  +
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 mt-auto">
              <button
                onClick={handleAddToCart}
                disabled={addingToCart || !selectedWeight}
                className="flex-1 py-3 px-6 border-2 border-[#5C3A21] text-[#5C3A21] font-semibold rounded-lg hover:bg-[#5C3A21] hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {addingToCart ? 'Added!' : 'Add to Cart'}
              </button>
              <button
                onClick={handleBuyNow}
                disabled={!selectedWeight}
                className="flex-1 py-3 px-6 bg-[#5C3A21] text-white font-semibold rounded-lg hover:bg-[#4a2e1a] transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Buy Now
              </button>
            </div>

            {/* ✅ Order on WhatsApp */}
            <button
              onClick={handleOrderOnWhatsApp}
              className="mt-3 w-full py-3 px-6 bg-[#25D366] text-white font-semibold rounded-lg hover:bg-[#1ebe5b] transition flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              Order on WhatsApp
            </button>

            {/* Delivery & Trust Info */}
            <div className="mt-6 pt-5 border-t border-gray-200 space-y-3 text-sm text-gray-600">
              <p className="flex items-start gap-2">
                <span className="text-[#5C3A21] mt-0.5">🚚</span>
                <span><span className="font-medium text-gray-800">Made to order</span> · ships in 1–2 weeks</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-[#5C3A21] mt-0.5">💰</span>
                <span><span className="font-medium text-gray-800">Delivery charge:</span> max ₹400 per order</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-[#5C3A21] mt-0.5">📦</span>
                <span>Any quantity · only the highest delivery charge in your cart applies, max ₹400 per order</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-[#5C3A21] mt-0.5">🔒</span>
                <span><span className="font-medium text-gray-800">Secure payments</span> · UPI, Cards &amp; Cash on Delivery</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-[#5C3A21] mt-0.5">✅</span>
                <span>Handcrafted &amp; quality-checked before dispatch</span>
              </p>

              {/* Pincode Check */}
              <div className="pt-3">
                <label className="block font-medium text-gray-800 mb-2">Check delivery to your area</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setPincode(val);
                      setDeliveryResult(false);
                      setDeliveryError('');
                      setDeliveryLocation('');
                    }}
                    placeholder="Enter pincode"
                    maxLength={6}
                    inputMode="numeric"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-gray-700 focus:outline-none focus:border-[#5C3A21]"
                  />
                  <button
                    onClick={handleCheckPincode}
                    disabled={deliveryLoading}
                    className="px-5 py-2 bg-[#5C3A21] text-white font-medium rounded-lg hover:bg-[#4a2e1a] transition disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {deliveryLoading ? 'Checking...' : 'Check'}
                  </button>
                </div>

                {deliveryResult && (
                  <div className="mt-3 p-3 bg-green-50 border border-green-300 rounded-lg space-y-1">
                    <p className="text-green-800 font-semibold">
                      Delivery available in {deliveryLocation}.
                    </p>
                    <p className="text-green-700 text-xs">Estimated: 1–2 weeks (made to order)</p>
                    <p className="text-green-700 text-xs">Cash on Delivery available</p>
                  </div>
                )}

                {deliveryError && (
                  <div className="mt-3 p-3 bg-red-50 border border-red-300 rounded-lg">
                    <p className="text-red-700 text-sm">{deliveryError}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;