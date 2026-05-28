const mongoose = require("mongoose");
const Cart = require("../models/cart.model");
const Book = require("../models/book.model");
const StudentBook = require("../models/studentBook.model");
const StudentBookBundle = require("../models/studentBookBundle.model");
const Student = require("../models/student.model");
const TradeOrder = require("../models/tradeOrder.model");
const Address = require("../models/address.model");
const Notification = require("../models/notification.model");
const status = require("../utils/statusCodes");
const { getBookImageUrl, getImagekitUrl } = require("../utils/imageUrl");

const CART_BOOK_POPULATE_FIELDS =
  "title author publisherId publisherName isbn bookType language edition originalPrice sellingPrice buybackPercentage tradeInEnabled stock coverImage status academicDistribution createdAt updatedAt";

const STUDENT_BOOK_POPULATE_FIELDS =
  "title author isbn bookType language edition originalPrice estimatedEarningPrice quantity exchangeEnabled adminSuggestedPrice images academicDistribution createdAt updatedAt";

const toNumber = (value, fallback = 1) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const getBuybackUnitValue = (book) => {
  const baseValue = Number(book.originalPrice ?? book.sellingPrice ?? 0);
  const buybackPercentage = Number(book.buybackPercentage ?? 0);

  return Math.max(0, Math.round(baseValue * (buybackPercentage / 100)));
};

const summarizeCartCredits = (items = []) => {
  const buyItems = items.filter((item) => item.itemType === "buy");
  const sellItems = items.filter((item) => item.itemType === "sell");
  const tradeInItems = sellItems.filter(
    (item) => (item.bookSource || "book") === "book",
  );
  const exchangeItems = sellItems.filter(
    (item) => (item.bookSource || "book") === "student-book",
  );

  const buySubtotal = buyItems.reduce(
    (sum, item) => sum + Number(item.lineTotal || 0),
    0,
  );
  const tradeInCredit = tradeInItems.reduce(
    (sum, item) => sum + Number(item.lineTotal || 0),
    0,
  );
  const exchangeCredit = exchangeItems.reduce(
    (sum, item) => sum + Number(item.lineTotal || 0),
    0,
  );

  return {
    buyItems,
    sellItems,
    tradeInItems,
    exchangeItems,
    buySubtotal,
    tradeInCredit,
    exchangeCredit,
    sellCredit: tradeInCredit + exchangeCredit,
    payableAmount: buySubtotal,
  };
};

const buildBookDetails = (
  book = {},
  fallbackBookId = null,
  bookSource = "book",
) => {
  // Handle null/undefined book
  if (!book || !book._id) {
    return {
      _id: fallbackBookId || null,
      title: null,
      author: null,
      publisherId: null,
      publisherName: null,
      isbn: null,
      bookType: null,
      language: null,
      edition: null,
      originalPrice: 0,
      sellingPrice: 0,
      buybackPercentage: 0,
      tradeInEnabled: false,
      stock: 0,
      coverImage: null,
      status: null,
      academicDistribution: [],
      createdAt: null,
      updatedAt: null,
    };
  }

  const isStudentBook = bookSource === "student-book";

  // For student books, get first image from images array
  let coverImage = null;
  if (isStudentBook) {
    if (Array.isArray(book.images) && book.images.length > 0) {
      coverImage = getImagekitUrl(book.images[0]);
    }
  } else {
    coverImage = getBookImageUrl(book.coverImage) || null;
  }

  return {
    _id: book._id || fallbackBookId || null,
    title: book.title || null,
    author: book.author || null,
    publisherId: book.publisherId || null,
    publisherName: book.publisherName || null,
    isbn: book.isbn || null,
    bookType: book.bookType || null,
    language: book.language || null,
    edition: book.edition || null,
    originalPrice: Number(book.originalPrice || 0),
    sellingPrice: isStudentBook
      ? Number(book.estimatedEarningPrice || book.adminSuggestedPrice || 0)
      : Number(book.sellingPrice || 0),
    buybackPercentage: Number(book.buybackPercentage || 0),
    tradeInEnabled: Boolean(book.tradeInEnabled || book.exchangeEnabled),
    stock: isStudentBook ? Number(book.quantity || 0) : Number(book.stock || 0),
    coverImage: coverImage,
    status: book.status || null,
    academicDistribution: Array.isArray(book.academicDistribution)
      ? book.academicDistribution
      : [],
    createdAt: book.createdAt || null,
    updatedAt: book.updatedAt || null,
  };
};

const formatCartResponse = (cartDoc) => {
  const data = cartDoc.toObject ? cartDoc.toObject() : cartDoc;

  const items = (data.items || []).map((item) => {
    const book = item.bookId || {};
    const bookSource = item.bookSource || "book";
    const bookDetails = buildBookDetails(book, item.bookId, bookSource);
    const quantity = Number(item.quantity || 0);
    const itemType = item.itemType || "buy";

    // For sell items with student books, use priceSnapshot directly
    // For buy items, use sellingPrice from priceSnapshot or book
    // For sell items with regular books, use buyback calculation
    let unitPrice = 0;
    if (itemType === "sell") {
      if (bookSource === "student-book") {
        unitPrice = Number(
          item.priceSnapshot ||
            book.adminSuggestedPrice ||
            book.estimatedEarningPrice ||
            0,
        );
      } else {
        unitPrice = getBuybackUnitValue(book);
      }
    } else {
      if (bookSource === 'bundle') {
        unitPrice = Number(item.priceSnapshot || book.bundleSellingPrice || book.bundleOriginalPrice || 0);
      } else {
        unitPrice = Number(item.priceSnapshot || book.sellingPrice || 0);
      }
    }

    // Get cover image based on book source
    let coverImage = null;
    if (bookSource === "student-book") {
      // For student books, get first image from images array
      if (Array.isArray(book.images) && book.images.length > 0) {
        coverImage = getImagekitUrl(book.images[0]);
      }
    } else if (bookSource === "bundle") {
      // For bundles, use bundle image if present
      coverImage = book.bundleImage ? getImagekitUrl(book.bundleImage) : getBookImageUrl(book.coverImage) || null;
    } else {
      // For regular books, use coverImage field
      coverImage = getBookImageUrl(book.coverImage) || null;
    }

    // If bundle, prepare included books list and compute bundle stock
    let bundleBooks = [];
    let bundleStock = 0;
    if (bookSource === 'bundle' && Array.isArray(book.books)) {
      bundleBooks = book.books.map((b) => buildBookDetails(b, b._id, 'book'));
      if (bundleBooks.length) {
        bundleStock = Math.min(...bundleBooks.map((b) => Number(b.stock || 0)));
      }
    }

    return {
      itemType,
      creditType:
        itemType === "sell"
          ? bookSource === "student-book"
            ? "exchange"
            : "trade-in"
          : "buy",
      bookId: book._id || item.bookId,
      bookSource,
      book: bookDetails,
      title: book.title || null,
      author: book.author || null,
      coverImage: coverImage,
      bookType: book.bookType || null,
      language: book.language || null,
      edition: book.edition || null,
      quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
      stock:
        bookSource === "student-book"
          ? Number(book.quantity || 0)
          : bookSource === 'bundle'
          ? Number(bundleStock)
          : Number(book.stock || 0),
      buybackPercentage: Number(
        item.buybackPercentageSnapshot || book.buybackPercentage || 0,
      ),
      // For bundle items, include the list of books inside the bundle
      ...(bookSource === 'bundle' ? { bundleBooks } : {}),
    };
  });

  const summary = summarizeCartCredits(items);

  return {
    studentId: data.studentId,
    totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
    totalBuyItems: summary.buyItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    ),
    totalSellItems: summary.sellItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    ),
    buySubtotal: summary.buySubtotal,
    tradeInCredit: summary.tradeInCredit,
    exchangeCredit: summary.exchangeCredit,
    sellCredit: summary.sellCredit,
    payableAmount: summary.payableAmount,
    totalAmount: summary.payableAmount,
    items,
    buyItems: summary.buyItems,
    sellItems: summary.sellItems,
    tradeInItems: summary.tradeInItems,
    exchangeItems: summary.exchangeItems,
  };
};

const getStudentOrThrow = async (studentId) => {
  const student = await Student.findOne({
    _id: studentId,
    deletedAt: null,
  });

  if (!student) {
    return null;
  }

  return student;
};

const getCartForStudent = async (studentId) => {
  let cart = await Cart.findOne({ studentId });

  if (!cart) {
    cart = await Cart.create({ studentId, items: [] });
  }

  return cart;
};

const populateCart = async (cartId) => {
  return Cart.findById(cartId).populate(
    "items.bookId",
    CART_BOOK_POPULATE_FIELDS,
  );
};

const populateCartWithMixedSources = async (cart) => {
  // Fetch books from Book, StudentBook and StudentBookBundle collections based on bookSource
  if (!cart || !cart.items) {
    return cart;
  }

  const populatedItems = await Promise.all(
    cart.items.map(async (item) => {
      const bookSource = item.bookSource || "book";
      let book = null;

      if (bookSource === "student-book") {
        book = await StudentBook.findById(item.bookId).select(
          STUDENT_BOOK_POPULATE_FIELDS,
        );
      } else if (bookSource === "bundle") {
        const bundle = await StudentBookBundle.findById(item.bookId);
        if (bundle) {
          const books = await Book.find({
            _id: { $in: bundle.bookIds || [] },
            deletedAt: null,
            status: 'Active',
          }).select(CART_BOOK_POPULATE_FIELDS);

          book = bundle.toObject ? bundle.toObject() : bundle;
          book.books = books;
        }
      } else {
        book = await Book.findById(item.bookId).select(
          CART_BOOK_POPULATE_FIELDS,
        );
      }

      return {
        ...(item.toObject ? item.toObject() : item),
        bookId: book || item.bookId, // If not found, keep original ID
      };
    }),
  );

  return {
    ...(cart.toObject ? cart.toObject() : cart),
    items: populatedItems,
  };
};

const getBookByIdAndSource = async (bookId, bookSource) => {
  if (bookSource === "student-book") {
    return StudentBook.findOne({
      _id: bookId,
      deletedAt: null,
      adminStatus: "accepted",
    });
  }
  if (bookSource === 'bundle') {
    return StudentBookBundle.findOne({ _id: bookId, deletedAt: null });
  }
  return Book.findOne({
    _id: bookId,
    deletedAt: null,
    status: "Active",
  });
};

const getBundleBooksForCartItem = async (bundle) => {
  const bundleIds = Array.isArray(bundle?.bookIds) ? bundle.bookIds : [];
  if (!bundleIds.length) {
    return [];
  }

  return Book.find({
    _id: { $in: bundleIds },
    deletedAt: null,
    status: 'Active',
  }).select(CART_BOOK_POPULATE_FIELDS);
};

const addItemToCart = async (req, res, itemType) => {
  try {
    const studentId = req.user.id;
    const { bookId, bundleId, quantity, bookSource: bodyBookSource } = req.body;

    const targetId = bundleId || bookId;
    if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Valid bookId or bundleId is required",
      });
    }

    const qty = toNumber(quantity, 1);

    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Quantity must be an integer greater than 0",
      });
    }

    const student = await getStudentOrThrow(studentId);

    if (!student) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Student not found",
      });
    }

    let book;
    let bookSource = bodyBookSource || "book";
    const isBundle = Boolean(bundleId || bodyBookSource === 'bundle');

    if (isBundle) {
      // Handle bundle add
      const bundle = await StudentBookBundle.findOne({ _id: targetId, deletedAt: null });
      if (!bundle) {
        return res.status(status.NotFound).json({ success: false, message: 'Bundle not found' });
      }

      // Check included books availability
      const books = await Book.find({ _id: { $in: bundle.bookIds || [] }, deletedAt: null, status: 'Active' }).select(CART_BOOK_POPULATE_FIELDS);
      if (!books.length || books.length !== (bundle.bookIds || []).length) {
        return res.status(status.BadRequest).json({ success: false, message: 'One or more bundle books are unavailable' });
      }

      const minStock = Math.min(...books.map((b) => Number(b.stock || 0)));
      if (itemType === 'buy') {
        if (minStock <= 0) {
          return res.status(status.BadRequest).json({ success: false, message: 'Bundle is out of stock' });
        }
        if (qty > minStock) {
          return res.status(status.BadRequest).json({ success: false, message: `Only ${minStock} bundle units available` });
        }
      }

      book = bundle;
      bookSource = 'bundle';
    } else if (itemType === "sell") {
      // For sell items, try StudentBook first (exchange listings), then fallback to Book (trade-in)
      book = await StudentBook.findOne({
        _id: targetId,
        deletedAt: null,
        adminStatus: "accepted",
      });
      if (book) {
        bookSource = "student-book";
      } else {
        // Fallback to regular Book for trade-in
        book = await Book.findOne({
          _id: targetId,
          deletedAt: null,
          status: "Active",
        });
      }
    } else {
      // For buy items, only look in Book collection
      book = await Book.findOne({
        _id: targetId,
        deletedAt: null,
        status: "Active",
      });
    }

    if (!book) {
      return res.status(status.NotFound).json({
        success: false,
        message:
          itemType === "sell"
            ? "Exchange or trade-in book not found"
            : isBundle
            ? "Bundle not found"
            : "Book not found",
      });
    }

    if (isBundle) {
      // bundle validations already done above
    } else if (itemType === "buy") {
      if (book.stock <= 0) {
        return res.status(status.BadRequest).json({
          success: false,
          message: "Book is out of stock",
        });
      }

      if (qty > book.stock) {
        return res.status(status.BadRequest).json({
          success: false,
          message: `Only ${book.stock} units available in stock`,
        });
      }
    } else {
      if (bookSource === "student-book") {
        // Validate student book exchange requirements
        if (!book.exchangeEnabled) {
          return res.status(status.BadRequest).json({
            success: false,
            message: "This book is not enabled for exchange",
          });
        }
        if (qty > Number(book.quantity || 0)) {
          return res.status(status.BadRequest).json({
            success: false,
            message: `Only ${book.quantity} units available for exchange`,
          });
        }
      } else {
        // Validate regular book trade-in requirements
        if (!book.tradeInEnabled || Number(book.buybackPercentage || 0) <= 0) {
          return res.status(status.BadRequest).json({
            success: false,
            message: "This book is not enabled for trade-in",
          });
        }
      }
    }

    const cart = await getCartForStudent(studentId);
    const existingItemIndex = cart.items.findIndex(
      (item) =>
        String(item.bookId) === String(targetId) &&
        (item.itemType || "buy") === itemType &&
        (item.bookSource || "book") === bookSource,
    );

    const priceToSnapshot = isBundle
      ? Number(book.bundleSellingPrice || book.bundleOriginalPrice || 0)
      : bookSource === "student-book"
      ? Number(book.adminSuggestedPrice || book.estimatedEarningPrice || 0)
      : Number(book.sellingPrice || 0);

    if (existingItemIndex > -1) {
      const nextQuantity = cart.items[existingItemIndex].quantity + qty;
      let maxQty;
      if (isBundle) {
        const books = await Book.find({ _id: { $in: book.bookIds || [] }, deletedAt: null, status: 'Active' }).select('stock');
        maxQty = Math.min(...books.map((b) => Number(b.stock || 0)));
      } else {
        maxQty =
          bookSource === "student-book"
            ? Number(book.quantity || 0)
            : Number(book.stock || 0);
      }

      if (nextQuantity > maxQty) {
        return res.status(status.BadRequest).json({
          success: false,
          message: `Only ${maxQty} units available`,
        });
      }

      cart.items[existingItemIndex].quantity = nextQuantity;
      cart.items[existingItemIndex].priceSnapshot = priceToSnapshot;
      cart.items[existingItemIndex].bookSource = bookSource;
      cart.items[existingItemIndex].itemType = itemType;
      if (bookSource === "book") {
        cart.items[existingItemIndex].buybackPercentageSnapshot = Number(
          book.buybackPercentage || 0,
        );
      }
    } else {
      cart.items.push({
        itemType,
        bookId: targetId,
        bookSource,
        quantity: qty,
        priceSnapshot: priceToSnapshot,
        buybackPercentageSnapshot:
          bookSource === "student-book" || isBundle
            ? 0
            : Number(book.buybackPercentage || 0),
      });
    }

    await cart.save();

    const populatedCart = await populateCartWithMixedSources(cart);

    return res.status(status.OK).json({
      success: true,
      message: isBundle
        ? 'Bundle added to cart'
        : itemType === "buy"
        ? "Book added to cart"
        : "Book added for trade-in",
      data: formatCartResponse(populatedCart),
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

const updateItemQuantity = async (req, res, itemType) => {
  try {
    const studentId = req.user.id;
    const { bookId } = req.params;
    const { quantity } = req.body;

    if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Valid bookId is required",
      });
    }

    const qty = toNumber(quantity, NaN);

    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Quantity must be an integer greater than 0",
      });
    }

    const cart = await Cart.findOne({ studentId });

    if (!cart) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Cart not found",
      });
    }

    const cartItem = cart.items.find(
      (item) =>
        String(item.bookId) === String(bookId) &&
        (item.itemType || "buy") === itemType,
    );

    if (!cartItem) {
      return res.status(status.NotFound).json({
        success: false,
        message:
          itemType === "buy"
            ? "Book not found in cart"
            : "Book not found in trade-in cart",
      });
    }

    const bookSource = cartItem.bookSource || "book";
    const book = await getBookByIdAndSource(bookId, bookSource);

    if (!book) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Book not found",
      });
    }

    let maxQty;
    if (bookSource === "student-book") {
      maxQty = Number(book.quantity || 0);
    } else if (bookSource === 'bundle') {
      const books = await Book.find({ _id: { $in: book.bookIds || [] }, deletedAt: null, status: 'Active' }).select('stock');
      maxQty = books.length ? Math.min(...books.map((b) => Number(b.stock || 0))) : 0;
    } else {
      maxQty = Number(book.stock || 0);
    }
    if (qty > maxQty) {
      return res.status(status.BadRequest).json({
        success: false,
        message: `Only ${maxQty} units available`,
      });
    }

    if (
      itemType === "sell" &&
      bookSource === "book" &&
      (!book.tradeInEnabled || Number(book.buybackPercentage || 0) <= 0)
    ) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "This book is not enabled for trade-in",
      });
    }

    const priceToSnapshot =
      bookSource === "student-book"
        ? Number(book.adminSuggestedPrice || book.estimatedEarningPrice || 0)
        : bookSource === 'bundle'
        ? Number(book.bundleSellingPrice || book.bundleOriginalPrice || 0)
        : Number(book.sellingPrice || 0);

    const itemIndex = cart.items.indexOf(cartItem);
    cart.items[itemIndex].quantity = qty;
    cart.items[itemIndex].priceSnapshot = priceToSnapshot;
    cart.items[itemIndex].itemType = itemType;
    if (bookSource === "book") {
      cart.items[itemIndex].buybackPercentageSnapshot = Number(
        book.buybackPercentage || 0,
      );
    }

    await cart.save();

    const populatedCart = await populateCartWithMixedSources(cart);

    return res.status(status.OK).json({
      success: true,
      message:
        itemType === "buy"
          ? "Cart quantity updated"
          : "Trade-in quantity updated",
      data: formatCartResponse(populatedCart),
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

const removeItemFromCart = async (req, res, itemType) => {
  try {
    const studentId = req.user.id;
    const { bookId } = req.params;

    if (!bookId || !mongoose.Types.ObjectId.isValid(bookId)) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Valid bookId is required",
      });
    }

    const cart = await Cart.findOne({ studentId });

    if (!cart) {
      return res.status(status.NotFound).json({
        success: false,
        message: "Cart not found",
      });
    }

    // Find the item to be removed and infer its source from the cart entry itself.
    const itemToRemove = cart.items.find(
      (item) =>
        String(item.bookId) === String(bookId) &&
        (item.itemType || "buy") === itemType,
    );

    if (!itemToRemove) {
      return res.status(status.NotFound).json({
        success: false,
        message:
          itemType === "buy"
            ? "Book not found in cart"
            : "Book not found in trade-in cart",
      });
    }

    const itemBookSource = itemToRemove.bookSource || "book";

    // Permanently delete StudentBook exchange listings when removed from sell cart
    if (
      itemType === "sell" &&
      (itemToRemove.bookSource || "book") === "student-book"
    ) {
      await StudentBook.deleteOne({ _id: bookId });
    }

    // Remove from cart
    cart.items = cart.items.filter(
      (item) =>
        !(
          String(item.bookId) === String(bookId) &&
          (item.itemType || "buy") === itemType &&
          (item.bookSource || "book") === itemBookSource
        ),
    );

    await cart.save();

    const populatedCart = await populateCartWithMixedSources(cart);

    return res.status(status.OK).json({
      success: true,
      message:
        itemType === "buy"
          ? "Book removed from cart"
          : "Book removed from trade-in cart",
      data: formatCartResponse(populatedCart),
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

const generateTradeOrderId = async () => {
  const count = await TradeOrder.countDocuments();
  const nextNumber = count + 1;
  return `TRD-${new Date().getFullYear()}-${String(nextNumber).padStart(4, "0")}`;
};

exports.addToCart = async (req, res) => addItemToCart(req, res, "buy");

exports.addSellBookToCart = async (req, res) => addItemToCart(req, res, "sell");

exports.getMyCart = async (req, res) => {
  try {
    const studentId = req.user.id;
    const cart = await Cart.findOne({ studentId });

    if (!cart) {
      return res.status(status.OK).json({
        success: true,
        data: {
          studentId,
          totalItems: 0,
          totalBuyItems: 0,
          totalSellItems: 0,
          buySubtotal: 0,
          tradeInCredit: 0,
          exchangeCredit: 0,
          sellCredit: 0,
          payableAmount: 0,
          totalAmount: 0,
          items: [],
          buyItems: [],
          sellItems: [],
          tradeInItems: [],
          exchangeItems: [],
        },
      });
    }

    // Populate cart items from both Book and StudentBook collections
    const populatedCart = await populateCartWithMixedSources(cart);

    return res.status(status.OK).json({
      success: true,
      data: formatCartResponse(populatedCart),
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.updateCartItemQuantity = async (req, res) =>
  updateItemQuantity(req, res, "buy");
exports.updateSellCartItemQuantity = async (req, res) =>
  updateItemQuantity(req, res, "sell");
exports.removeCartItem = async (req, res) =>
  removeItemFromCart(req, res, "buy");
exports.removeSellCartItem = async (req, res) =>
  removeItemFromCart(req, res, "sell");

exports.clearCart = async (req, res) => {
  try {
    const studentId = req.user.id;

    const cart = await Cart.findOne({ studentId });

    if (!cart) {
      return res.status(status.OK).json({
        success: true,
        message: "Cart is already empty",
        data: {
          studentId,
          totalItems: 0,
          totalBuyItems: 0,
          totalSellItems: 0,
          buySubtotal: 0,
          tradeInCredit: 0,
          exchangeCredit: 0,
          sellCredit: 0,
          payableAmount: 0,
          totalAmount: 0,
          items: [],
          buyItems: [],
          sellItems: [],
          tradeInItems: [],
          exchangeItems: [],
        },
      });
    }

    cart.items = [];
    await cart.save();

    return res.status(status.OK).json({
      success: true,
      message: "Cart cleared successfully",
      data: {
        studentId,
        totalItems: 0,
        totalBuyItems: 0,
        totalSellItems: 0,
        buySubtotal: 0,
        tradeInCredit: 0,
        exchangeCredit: 0,
        sellCredit: 0,
        payableAmount: 0,
        totalAmount: 0,
        items: [],
        buyItems: [],
        sellItems: [],
        tradeInItems: [],
        exchangeItems: [],
      },
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};

exports.checkoutCart = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { notes, addressId, shippingAddress, shippingCharge } =
      req.body || {};
    const shippingChargeValue = Number(shippingCharge || 0);

    if (!Number.isFinite(shippingChargeValue) || shippingChargeValue < 0) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Invalid shippingCharge",
      });
    }

    const cart = await Cart.findOne({ studentId });

    if (!cart || !cart.items.length) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Cart is empty",
      });
    }

    const populatedCart = await populateCartWithMixedSources(cart);
    const cartData = formatCartResponse(populatedCart);
    const buyItems = cartData.items.filter((item) => item.itemType === "buy");
    const sellItems = cartData.items.filter((item) => item.itemType === "sell");
    const tradeInItems = sellItems.filter(
      (item) => (item.bookSource || "book") === "book",
    );
    const exchangeItems = sellItems.filter(
      (item) => (item.bookSource || "book") === "student-book",
    );
    const tradeInCredit = tradeInItems.reduce(
      (sum, item) => sum + Number(item.lineTotal || 0),
      0,
    );
    const exchangeCredit = exchangeItems.reduce(
      (sum, item) => sum + Number(item.lineTotal || 0),
      0,
    );
    const sellCredit = tradeInCredit + exchangeCredit;

    if (!buyItems.length) {
      return res.status(status.BadRequest).json({
        success: false,
        message: "Add at least one new book to buy before checkout",
      });
    }

    const bookUpdates = [];
    const buyOrderItems = [];
    const sellOrderItems = [];

    for (const item of buyItems) {
      if ((item.bookSource || 'book') === 'bundle') {
        const bundleDoc = await StudentBookBundle.findOne({
          _id: item.bookId,
          deletedAt: null,
          bundleType: 'admin',
          status: 'active',
        });

        if (!bundleDoc) {
          return res.status(status.NotFound).json({
            success: false,
            message: `Bundle not found: ${item.title}`,
          });
        }

        const bundleBooks = await getBundleBooksForCartItem(bundleDoc);
        if (!bundleBooks.length || bundleBooks.length !== (bundleDoc.bookIds || []).length) {
          return res.status(status.BadRequest).json({
            success: false,
            message: `One or more books in bundle are unavailable: ${bundleDoc.title || item.title}`,
          });
        }

        const bundleStock = Math.min(...bundleBooks.map((bundleBook) => Number(bundleBook.stock || 0)));
        if (bundleStock < item.quantity) {
          return res.status(status.BadRequest).json({
            success: false,
            message: `Only ${bundleStock} bundle units available for ${bundleDoc.title || item.title}`,
          });
        }

        for (const bundleBook of bundleBooks) {
          bookUpdates.push({ book: bundleBook, delta: -item.quantity, bookSource: 'book' });
        }

        buyOrderItems.push({
          bookId: bundleDoc._id,
          bundleId: bundleDoc._id,
          title: bundleDoc.title || item.title,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
          itemType: 'buy',
          bookSource: 'bundle',
          bundleBooks: bundleBooks.map((bundleBook) => ({
            bookId: bundleBook._id,
            title: bundleBook.title,
            author: bundleBook.author,
            sellingPrice: Number(bundleBook.sellingPrice || 0),
            stock: Number(bundleBook.stock || 0),
          })),
        });

        continue;
      }

      const book = await Book.findOne({
        _id: item.bookId,
        deletedAt: null,
        status: "Active",
      });

      if (!book) {
        return res.status(status.NotFound).json({
          success: false,
          message: `Book not found: ${item.title}`,
        });
      }

      if (book.stock < item.quantity) {
        return res.status(status.BadRequest).json({
          success: false,
          message: `Only ${book.stock} units available for ${book.title}`,
        });
      }

      bookUpdates.push({ book, delta: -item.quantity });
      buyOrderItems.push({
        bookId: book._id,
        bundleId: null,
        title: book.title,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
        itemType: "buy",
        bookSource: 'book',
      });
    }

    for (const item of sellItems) {
      const sellBookId =
        item.bookId && item.bookId._id ? item.bookId._id : item.bookId;
      const cartItem = populatedCart.items.find((ci) => {
        const cartItemBookId =
          ci.bookId && ci.bookId._id ? ci.bookId._id : ci.bookId;
        return (
          String(cartItemBookId) === String(sellBookId) &&
          (ci.itemType || "buy") === "sell"
        );
      });

      let bookSource = cartItem?.bookSource || "book";
      let book = null;

      if (bookSource === "student-book") {
        book =
          cartItem?.bookId && cartItem.bookId._id
            ? cartItem.bookId
            : await StudentBook.findOne({
                _id: sellBookId,
                deletedAt: null,
                adminStatus: "accepted",
              });
      } else {
        book =
          cartItem?.bookId && cartItem.bookId._id
            ? cartItem.bookId
            : await getBookByIdAndSource(sellBookId, "book");

        // If the cart item was created before bookSource existed, prefer StudentBook when it exists.
        if (!book) {
          const studentBook = await StudentBook.findOne({
            _id: sellBookId,
            deletedAt: null,
            adminStatus: "accepted",
          });

          if (studentBook) {
            bookSource = "student-book";
            book = studentBook;
          }
        }
      }

      if (!book) {
        return res.status(status.NotFound).json({
          success: false,
          message: `${bookSource === "student-book" ? "Exchange" : "Trade-in"} book not found: ${item.title || cartItem?.title || "Unknown book"}`,
        });
      }

      if (bookSource === "book") {
        if (!book.tradeInEnabled || Number(book.buybackPercentage || 0) <= 0) {
          return res.status(status.BadRequest).json({
            success: false,
            message: `Trade-in is disabled for ${book.title}`,
          });
        }
      } else {
        if (!book.exchangeEnabled) {
          return res.status(status.BadRequest).json({
            success: false,
            message: `Exchange is disabled for ${book.title}`,
          });
        }
      }

      bookUpdates.push({
        book,
        delta: bookSource === "student-book" ? -item.quantity : item.quantity,
        bookSource,
      });
      sellOrderItems.push({
        bookId: book._id,
        title: book.title,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.lineTotal,
        itemType: "sell",
        bookSource,
        creditType: bookSource === "student-book" ? "exchange" : "trade-in",
        buybackPercentage: bookSource === "book" ? item.buybackPercentage : 0,
      });
    }

    let addressSnapshot = null;
    let usedAddressId = null;

    if (addressId) {
      if (!mongoose.Types.ObjectId.isValid(addressId)) {
        return res
          .status(status.BadRequest)
          .json({ success: false, message: "Invalid addressId" });
      }
      const addr = await Address.findOne({
        _id: addressId,
        studentId,
        deletedAt: null,
      });
      if (!addr) {
        return res
          .status(status.NotFound)
          .json({ success: false, message: "Address not found" });
      }
      usedAddressId = addr._id;
      addressSnapshot = {
        fullName: addr.fullName,
        phone: addr.phone,
        label: addr.label,
        addressLine1: addr.addressLine1,
        addressLine2: addr.addressLine2,
        city: addr.city,
        state: addr.state,
        country: addr.country,
        pincode: addr.pincode,
      };
    } else if (shippingAddress) {
      // allow simple string or object
      if (typeof shippingAddress === "string") {
        addressSnapshot = { addressLine1: shippingAddress };
      } else if (typeof shippingAddress === "object") {
        addressSnapshot = shippingAddress;
      }
    }

    const tradeOrderId = await generateTradeOrderId();
    const payableAmountWithShipping =
      Number(cartData.payableAmount || 0) + shippingChargeValue;

    const tradeOrder = await TradeOrder.create({
      tradeOrderId,
      studentId,
      buyItems: buyOrderItems,
      sellItems: sellOrderItems,
      buySubtotal: cartData.buySubtotal,
      sellCredit,
      tradeInCredit,
      exchangeCredit,
      exchangeStatus: exchangeCredit > 0 ? "pending_review" : "not_required",
      payableAmount: Number(cartData.payableAmount || 0) + shippingChargeValue,
      totalAmount: Number(cartData.payableAmount || 0) + shippingChargeValue,
      shippingCharge: shippingChargeValue,
      status: "Completed",
      notes: notes || "",
      addressId: usedAddressId,
      shippingAddress: addressSnapshot,
    });

    for (const update of bookUpdates) {
      if (update.bookSource === "student-book") {
        const previousQuantity = Number(update.book.quantity || 0);
        const nextQuantity = Math.max(previousQuantity + update.delta, 0);

        if (nextQuantity === 0) {
          // 🔔 Fire Out of Stock Notification
          try {
            const outOfStockNotif = new Notification({
              type: "stock_alert",
              target: "admin",
              title: "Student Book Sold Out (Out of Stock)",
              message: `The student-listed book "${update.book.title}" by ${update.book.author || "Unknown"} is out of stock (Qty: 0) because it was fully purchased/exchanged in order ${tradeOrder.tradeOrderId}.`,
            });
            await outOfStockNotif.save();
            console.log("✅ Stock alert notification created for student book:", outOfStockNotif._id);
          } catch (notifErr) {
            console.error("❌ Stock alert notification error:", notifErr);
          }

          await StudentBook.deleteOne({ _id: update.book._id });
          continue;
        } else if (nextQuantity < previousQuantity) {
          update.book.quantity = nextQuantity;
          update.book.saleStatus = "partially_sold";
        } else {
          update.book.quantity = nextQuantity;
          update.book.saleStatus = "available";
        }
      } else {
        const previousStock = Number(update.book.stock || 0);
        const nextStock = Math.max(previousStock + update.delta, 0);
        update.book.stock = nextStock;
      }
      await update.book.save();
    }

    cart.items = [];
    await cart.save();

    return res.status(status.CREATED).json({
      success: true,
      message: "Checkout completed successfully",
      data: {
        orderId: tradeOrder.tradeOrderId,
        tradeOrderId: tradeOrder.tradeOrderId,
        studentId,
        buySubtotal: tradeOrder.buySubtotal,
        sellCredit: tradeOrder.sellCredit,
        tradeInCredit: tradeOrder.tradeInCredit,
        exchangeCredit: tradeOrder.exchangeCredit,
        exchangeStatus: tradeOrder.exchangeStatus,
        payableAmount: tradeOrder.payableAmount,
        totalAmount: tradeOrder.payableAmount,
        shippingCharge: tradeOrder.shippingCharge,
        addressId: tradeOrder.addressId,
        shippingAddress: tradeOrder.shippingAddress,
        buyItems: tradeOrder.buyItems,
        sellItems: tradeOrder.sellItems,
      },
    });
  } catch (error) {
    return res.status(status.InternalServerError).json({
      success: false,
      message: error.message,
    });
  }
};
