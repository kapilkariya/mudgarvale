const Product = require('../models/Product');

// @desc    Get all products (admin)
// @route   GET /api/admin/products
// @access  Private (Admin)
const getAllProducts = async (req, res) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    console.error('Get all products error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products',
      error: error.message,
    });
  }
};

// @desc    Update product
// @route   PUT /api/admin/products/:id
// @access  Private (Admin)
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, category, weights, pricePerWeight, isActive } = req.body;

    // Find product
    let product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Update fields
    if (name) product.name = name;
    if (description) product.description = description;
    if (category) product.category = category;
    if (weights) product.weights = weights;
    if (pricePerWeight) product.pricePerWeight = pricePerWeight;
    if (typeof isActive === 'boolean') product.isActive = isActive;

    if (req.body.image && req.body.image !== product.image) {
      product.image = req.body.image;
    }

    await product.save();

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update product',
      error: error.message,
    });
  }
};

// @desc    Delete product
// @route   DELETE /api/admin/products/:id
// @access  Private (Admin)
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    // Find product
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    // Delete product
    await Product.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete product',
      error: error.message,
    });
  }
};

// @desc    One-off dev rename: Indian Hanuman Gada Model: 10 → Indian Ram Gada Model: 10
// @route   POST /api/admin/dev/rename-product
// @access  Private (Admin)
// @desc    Dev: add default lengthPerWeight to gada products missing it
// @route   POST /api/admin/dev/rename-product
// @access  Private (Admin)
// @desc    Dev: add default lengthPerWeight to all mudgar products
// @route   POST /api/admin/dev/rename-product
// @access  Private (Admin)
const devRenameProduct = async (req, res) => {
  try {
    const details = [];

    // Helper: create product if name doesn't exist, otherwise update it
    const addOrUpdateProduct = async (data, pricePerWeight) => {
      const existing = await Product.findOne({ name: data.name });

      if (existing) {
        existing.set({
          ...data,
          pricePerWeight,
        });
        await existing.save();

        details.push({ name: data.name, status: 'updated', id: existing._id });
        return;
      }

      const product = await Product.create({
        ...data,
        pricePerWeight,
        lengthPerWeight: {},
        isActive: true,
        isSpecial: false,
      });

      details.push({ name: data.name, status: 'created', id: product._id });
    };

    // --- 1. Pushup Bar — 2 kg, ₹1250 ---
    await addOrUpdateProduct(
      {
        name: 'Pushup Bar',
        category: 'senaboard',
        image: 'sena11',
        images: ['sena11_2', 'sena11_3', 'sena11_4'],
        weights: ['2'],
        description: 'Pushup Bar for upper body strength training.',
      },
      { '2': 1250 }
    );

    // --- 2. Wooden bricks — 2 kg, ₹1150 ---
    await addOrUpdateProduct(
      {
        name: 'Wooden bricks',
        category: 'yoga',
        image: 'yogablock2',
        images: ['yogablock2_2', 'yogablock2_3'],
        weights: ['2'],
        description: 'Wooden bricks for yoga and traditional fitness practice.',
      },
      { '2': 1150 }
    );

    // --- 3. Senaboard Model: 7 — 2 kg, ₹1000 ---
    await addOrUpdateProduct(
      {
        name: 'Senaboard Model: 7',
        category: 'senaboard',
        image: 'sena12',
        images: ['sena12_2'],
        weights: ['2'],
        description: 'Sena PushupBoard Model 7 for upper body training.',
      },
      { '2': 1000 }
    );

    // --- 4. Tagada Gada Model:17 — 2–20 kg, ₹500/kg ---
    await addOrUpdateProduct(
      {
        name: 'Tagada Gada Model:17',
        category: 'gada',
        image: 'gada17',
        images: [],
        weights: ['2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18','19','20'],
        description: 'Tagada Gada Model 17, traditional Indian gada for strength training.',
      },
      {
        '2': 1000, '3': 1500, '4': 2000, '5': 2500,
        '6': 3000, '7': 3500, '8': 4000, '9': 4500, '10': 5000,
        '11': 5500, '12': 6000, '13': 6500, '14': 7000, '15': 7500,
        '16': 8000, '17': 8500, '18': 9000, '19': 9500, '20': 10000,
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Dev update applied',
      details,
    });
  } catch (error) {
    console.error('Dev update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update product',
      error: error.message,
    });
  }
};
module.exports = {
  getAllProducts,
  updateProduct,
  deleteProduct,
  devRenameProduct,
};