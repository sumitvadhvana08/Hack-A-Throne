import type { LanguageCode } from "../types/index.ts";

export interface SellerTranslation {
  brandTag: string;
  languageLabel: string;
  switchToBuyer: string;
  backToLanding: string;
  nav: {
    dashboard: string;
    products: string;
    studio: string;
    pricing: string;
    enquiries: string;
    orders: string;
    messages: string;
    profile: string;
  };
  actions: {
    addNewProduct: string;
    createCatalogue: string;
    enhanceImage: string;
    calculatePrice: string;
    viewEnquiries: string;
    save: string;
    saving: string;
    saved: string;
    cancel: string;
    close: string;
    edit: string;
    delete: string;
    undo: string;
    view: string;
    publish: string;
    unpublish: string;
    duplicate: string;
    exportGem: string;
    search: string;
    clearFilters: string;
    send: string;
  };
  dashboard: {
    welcomePrefix: string;
    welcomeSubtitle: string;
    listenWelcome: string;
    totalProducts: string;
    publishedProducts: string;
    pendingEnquiries: string;
    activeOrders: string;
    salesOverview: string;
    monthlyRevenue: string;
    completedOrders: string;
    avgOrderValue: string;
    quickActionsTitle: string;
    quickActionsSubtitle: string;
    recentProducts: string;
    recentEnquiries: string;
    aiRecommendations: string;
    viewAll: string;
    noProductsYet: string;
    noEnquiriesYet: string;
    recPublishDrafts: string;
    recLowStock: string;
    recPendingEnquiries: string;
    recEnhancePhotos: string;
    recAllGreat: string;
    illustrativeNote: string;
  };
  products: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    allStatuses: string;
    publishedOnly: string;
    draftsOnly: string;
    outOfStockOnly: string;
    stockLabel: string;
    moqLabel: string;
    sellingPrice: string;
    wholesalePrice: string;
    materialLabel: string;
    noProductsTitle: string;
    noProductsDesc: string;
    removedToast: string;
    editProductTitle: string;
    productDetailsTitle: string;
    titleEn: string;
    titleHi: string;
    descEn: string;
    descHi: string;
    category: string;
    materials: string;
    dimensions: string;
    availableQty: string;
    minOrderQty: string;
    updateSuccess: string;
    validationRequired: string;
  };
  studio: {
    eyebrow: string;
    title: string;
    subtitle: string;
    uploadPhoto: string;
    openCamera: string;
    capturePhoto: string;
    closeCamera: string;
    cameraError: string;
    uploadedImages: string;
    presets: string;
    catalogImages: string;
    beforeLabel: string;
    afterLabel: string;
    sideBySide: string;
    sliderView: string;
    processing: string;
    editImageBtn: string;
    applyChanges: string;
    resetEdits: string;
    regenerate: string;
    saveEnhanced: string;
    useForListing: string;
    aiAnalyzeBtn: string;
    analyzing: string;
    aiUnavailableTitle: string;
    aiUnavailableDesc: string;
    cropAspect: string;
    rotateLabel: string;
    rotateLeft: string;
    rotateRight: string;
    brightness: string;
    contrast: string;
    saturation: string;
    backgroundLabel: string;
    removeBgToggle: string;
    bgOriginal: string;
    bgWhite: string;
    bgStone: string;
    bgLinen: string;
    bgIce: string;
    aiFeedbackTitle: string;
    lighting: string;
    framing: string;
    background: string;
    recommendedBackdrop: string;
    savedToast: string;
    preserveNotice: string;
  };
  pricing: {
    eyebrow: string;
    title: string;
    subtitle: string;
    selectProduct: string;
    customProduct: string;
    rawMaterialCost: string;
    laborCostPerHour: string;
    manufacturingHours: string;
    manufacturingExpenses: string;
    packagingCost: string;
    transportCost: string;
    desiredMargin: string;
    moqLabel: string;
    totalProductionCost: string;
    calculateBtn: string;
    suggestedSellingPrice: string;
    wholesalePriceLabel: string;
    estimatedProfit: string;
    profitMarginLabel: string;
    fairRangeLabel: string;
    breakdownTitle: string;
    material: string;
    labor: string;
    expensesPackShip: string;
    profit: string;
    bulkDiscountsTitle: string;
    unitsPlus: string;
    explanationTitle: string;
    comparablesTitle: string;
    readyTitle: string;
    readyDesc: string;
    finalSellingPrice: string;
    savePriceBtn: string;
    priceSaved: string;
  };
  enquiries: {
    title: string;
    subtitle: string;
    all: string;
    new: string;
    countered: string;
    accepted: string;
    declined: string;
    buyerLabel: string;
    productLabel: string;
    qtyLabel: string;
    dateLabel: string;
    offeredPrice: string;
    totalValue: string;
    respondBtn: string;
    sendQuotation: string;
    acceptBtn: string;
    rejectBtn: string;
    convertToOrder: string;
    counterModalTitle: string;
    counterPriceLabel: string;
    timelineDaysLabel: string;
    notePlaceholder: string;
    sendOfferBtn: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  orders: {
    title: string;
    subtitle: string;
    all: string;
    pending: string;
    processing: string;
    dispatched: string;
    completed: string;
    orderNumber: string;
    buyerOrg: string;
    deliveryLocation: string;
    markProcessing: string;
    markDispatched: string;
    markCompleted: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  messages: {
    title: string;
    subtitle: string;
    empty: string;
    translate: string;
    translating: string;
    placeholder: string;
    translationUnavailable: string;
  };
  profile: {
    title: string;
    subtitle: string;
    businessName: string;
    artisanName: string;
    photoLogo: string;
    uploadLogo: string;
    locationCluster: string;
    stateLabel: string;
    craftSpecialisation: string;
    yearsExperience: string;
    productsManufactured: string;
    productionCapacity: string;
    contactInfo: string;
    certifications: string;
    bioLabel: string;
    saveProfile: string;
    profileSaved: string;
  };
  statuses: Record<string, string>;
}

export const SELLER_TRANSLATIONS: Record<LanguageCode, SellerTranslation> = {
  en: {
    brandTag: "Artisan Studio",
    languageLabel: "Language",
    switchToBuyer: "Buyer Marketplace",
    backToLanding: "Home Page",
    nav: {
      dashboard: "Dashboard",
      products: "Products",
      studio: "AI Image Studio",
      pricing: "Pricing Assistant",
      enquiries: "Buyer Enquiries",
      orders: "Orders",
      messages: "Messages",
      profile: "Business Profile",
    },
    actions: {
      addNewProduct: "Add New Product",
      createCatalogue: "AI Voice Cataloguer",
      enhanceImage: "Open AI Studio",
      calculatePrice: "Pricing Assistant",
      viewEnquiries: "View Enquiries",
      save: "Save Changes",
      saving: "Saving...",
      saved: "Saved",
      cancel: "Cancel",
      close: "Close",
      edit: "Edit",
      delete: "Delete",
      undo: "Undo",
      view: "View Details",
      publish: "Publish",
      unpublish: "Unpublish",
      duplicate: "Duplicate",
      exportGem: "Export JSON",
      search: "Search",
      clearFilters: "Clear Filters",
      send: "Send",
    },
    dashboard: {
      welcomePrefix: "Namaste",
      welcomeSubtitle: "Your AI-powered digital business manager for craft cataloging, pricing, and B2B orders.",
      listenWelcome: "Listen",
      totalProducts: "Total Products",
      publishedProducts: "Published Listings",
      pendingEnquiries: "Pending Enquiries",
      activeOrders: "Active Orders",
      salesOverview: "Sales Overview",
      monthlyRevenue: "Monthly Revenue",
      completedOrders: "Completed Orders",
      avgOrderValue: "Average Order Value",
      quickActionsTitle: "AI Business Assistant",
      quickActionsSubtitle: "Enhance product photos, speak in your regional language to build bilingual catalogues, or calculate fair wholesale prices.",
      recentProducts: "Recent Products",
      recentEnquiries: "Recent Buyer Enquiries",
      aiRecommendations: "AI Recommendations",
      viewAll: "View All",
      noProductsYet: "No products added yet. Use the AI Cataloguer to create your first listing.",
      noEnquiriesYet: "No buyer enquiries yet. Published listings will appear to B2B buyers.",
      recPublishDrafts: "draft listing(s) are ready. Publish them to reach B2B buyers.",
      recLowStock: "product(s) have low stock (5 or fewer units). Update inventory soon.",
      recPendingEnquiries: "pending buyer enquiry(ies) awaiting your quotation or response.",
      recEnhancePhotos: "Use AI Image Studio to give your product photos a clean studio backdrop.",
      recAllGreat: "Your catalogue is healthy and active. Keep responding quickly to buyer enquiries.",
      illustrativeNote: "Figures reflect current workspace records.",
    },
    products: {
      title: "Products & Inventory",
      subtitle: "Manage your handcrafted catalogue, stock quantities, and wholesale pricing.",
      searchPlaceholder: "Search by product name, material, or tag...",
      allCategories: "All Categories",
      allStatuses: "All Statuses",
      publishedOnly: "Published",
      draftsOnly: "Drafts",
      outOfStockOnly: "Out of Stock",
      stockLabel: "Available Qty",
      moqLabel: "MOQ",
      sellingPrice: "Selling Price",
      wholesalePrice: "Wholesale",
      materialLabel: "Material",
      noProductsTitle: "No products found",
      noProductsDesc: "Add a new product with AI Voice Cataloguer or adjust your search filters.",
      removedToast: "Removed product",
      editProductTitle: "Edit Product Details",
      productDetailsTitle: "Product Details",
      titleEn: "Product Name (English)",
      titleHi: "Product Name (Hindi)",
      descEn: "Description (English)",
      descHi: "Description (Hindi)",
      category: "Category",
      materials: "Materials (comma separated)",
      dimensions: "Dimensions",
      availableQty: "Available Quantity",
      minOrderQty: "Minimum Order Quantity (MOQ)",
      updateSuccess: "Product updated successfully.",
      validationRequired: "Product name and valid selling price are required.",
    },
    studio: {
      eyebrow: "AI Product Photography",
      title: "AI Image Studio",
      subtitle: "Clean backgrounds, balance lighting, and prepare e-commerce photos while preserving every original craft detail.",
      uploadPhoto: "Upload Photo(s)",
      openCamera: "Use Camera",
      capturePhoto: "Capture Photo",
      closeCamera: "Close Camera",
      cameraError: "Camera access is unavailable on this device or permission was denied. Please upload a photo instead.",
      uploadedImages: "Session Photos",
      presets: "Studio Presets",
      catalogImages: "Your Product Photos",
      beforeLabel: "BEFORE · Original",
      afterLabel: "AFTER · AI Enhanced",
      sideBySide: "Side-by-Side",
      sliderView: "Slider",
      processing: "Enhancing...",
      editImageBtn: "Edit Image",
      applyChanges: "Apply Changes",
      resetEdits: "Reset Edits",
      regenerate: "Regenerate Enhancement",
      saveEnhanced: "Save Enhanced Image",
      useForListing: "Use for Product Listing",
      aiAnalyzeBtn: "AI Quality & Craft Check",
      analyzing: "Analyzing...",
      aiUnavailableTitle: "Live Gemini Vision Analysis Not Configured",
      aiUnavailableDesc: "GEMINI_API_KEY is not set on the server. On-device studio enhancement (background cleanup, lighting, crop, rotate) works normally, and live AI vision feedback will activate once the API key is configured.",
      cropAspect: "Crop & Aspect Ratio",
      rotateLabel: "Rotate",
      rotateLeft: "Rotate -90°",
      rotateRight: "Rotate +90°",
      brightness: "Brightness",
      contrast: "Contrast",
      saturation: "Color Richness",
      backgroundLabel: "Studio Background",
      removeBgToggle: "Clean Background",
      bgOriginal: "Keep Original",
      bgWhite: "Pure White",
      bgStone: "Soft Stone",
      bgLinen: "Warm Linen",
      bgIce: "Studio Ice",
      aiFeedbackTitle: "AI Photography Feedback",
      lighting: "Lighting",
      framing: "Framing",
      background: "Background",
      recommendedBackdrop: "Recommended Backdrop",
      savedToast: "Enhanced image downloaded! Your original photo remains safely preserved.",
      preserveNotice: "Original shape, embroidery, weave, and textures are strictly preserved.",
    },
    pricing: {
      eyebrow: "Transparent Pricing Intelligence",
      title: "AI Dynamic Pricing Assistant",
      subtitle: "Calculate true production cost, protect your labour value, and set fair retail & B2B wholesale prices.",
      selectProduct: "Select Product to Price",
      customProduct: "Custom Calculation (New Item)",
      rawMaterialCost: "Raw Material Cost (₹)",
      laborCostPerHour: "Labour Rate / Hour (₹)",
      manufacturingHours: "Manufacturing Time (Hours)",
      manufacturingExpenses: "Other Mfg. Expenses (₹)",
      packagingCost: "Packaging Cost (₹)",
      transportCost: "Transportation Cost (₹)",
      desiredMargin: "Desired Profit Margin (%)",
      moqLabel: "Minimum Order Qty (MOQ)",
      totalProductionCost: "Total Production Cost",
      calculateBtn: "Calculate Recommended Price",
      suggestedSellingPrice: "Suggested Selling Price",
      wholesalePriceLabel: "Suggested Wholesale Price",
      estimatedProfit: "Estimated Profit / Unit",
      profitMarginLabel: "Profit Margin",
      fairRangeLabel: "Market Reference Range",
      breakdownTitle: "Transparent Cost & Profit Breakdown",
      material: "Material",
      labor: "Labour",
      expensesPackShip: "Mfg/Pack/Ship",
      profit: "Est. Profit",
      bulkDiscountsTitle: "Bulk Discount Suggestions",
      unitsPlus: "units+",
      explanationTitle: "How This Price Was Calculated",
      comparablesTitle: "Similar Craft Comparables (Reference Data)",
      readyTitle: "Enter your costs to calculate",
      readyDesc: "All calculations are transparent. You always have the final say on your selling price.",
      finalSellingPrice: "Your Final Selling Price (₹)",
      savePriceBtn: "Save Price to Product",
      priceSaved: "Price Saved",
    },
    enquiries: {
      title: "B2B Buyer Enquiries",
      subtitle: "Review incoming wholesale requests, send quotations, and convert accepted enquiries into orders.",
      all: "All Enquiries",
      new: "New",
      countered: "Quoted",
      accepted: "Accepted",
      declined: "Declined",
      buyerLabel: "Buyer / Business",
      productLabel: "Requested Product",
      qtyLabel: "Quantity",
      dateLabel: "Enquiry Date",
      offeredPrice: "Requested Price",
      totalValue: "Total Value",
      respondBtn: "Send Quotation",
      sendQuotation: "Send Quotation",
      acceptBtn: "Accept & Convert to Order",
      rejectBtn: "Reject",
      convertToOrder: "Converted to Order",
      counterModalTitle: "Send B2B Quotation",
      counterPriceLabel: "Quoted Price / Unit (₹)",
      timelineDaysLabel: "Production Timeline (Days)",
      notePlaceholder: "Add packaging, shipping, or customization notes...",
      sendOfferBtn: "Send Quotation",
      emptyTitle: "No buyer enquiries in this view",
      emptyDesc: "When B2B buyers request quotes for your published products, they will appear here.",
    },
    orders: {
      title: "Order Management",
      subtitle: "Track confirmed B2B orders from production through dispatch and completion.",
      all: "All Orders",
      pending: "Pending",
      processing: "Processing",
      dispatched: "Dispatched",
      completed: "Completed",
      orderNumber: "Order #",
      buyerOrg: "Buyer Organization",
      deliveryLocation: "Delivery",
      markProcessing: "Start Processing",
      markDispatched: "Mark Dispatched",
      markCompleted: "Mark Completed",
      emptyTitle: "No orders in this stage",
      emptyDesc: "Accepted buyer enquiries automatically convert into confirmed orders here.",
    },
    messages: {
      title: "Buyer Conversations",
      subtitle: "Direct B2B messaging with instant language translation.",
      empty: "No messages yet. Buyer conversations will appear here.",
      translate: "Translate",
      translating: "Translating...",
      placeholder: "Write a reply in your preferred language...",
      translationUnavailable: "Live translation requires GEMINI_API_KEY configured on the server.",
    },
    profile: {
      title: "Artisan Business Profile",
      subtitle: "Manage your business identity, craft specialisation, and production capacity shown to B2B buyers.",
      businessName: "Artisan / Business Name",
      artisanName: "Owner / Master Artisan Name",
      photoLogo: "Business Photo or Logo",
      uploadLogo: "Change Photo",
      locationCluster: "City / Craft Cluster",
      stateLabel: "State",
      craftSpecialisation: "Craft Specialisation",
      yearsExperience: "Years of Experience",
      productsManufactured: "Products Manufactured",
      productionCapacity: "Monthly Production Capacity",
      contactInfo: "Contact Information",
      certifications: "Certifications (GI Tag / Handloom Mark)",
      bioLabel: "Business Description & Story",
      saveProfile: "Save Business Profile",
      profileSaved: "Business profile updated!",
    },
    statuses: {
      new: "New Enquiry",
      countered: "Quoted",
      accepted: "Accepted",
      declined: "Rejected",
      confirmed: "Pending",
      in_production: "Processing",
      shipped: "Dispatched",
      completed: "Completed",
      verified: "Verified",
      pending: "Pending Review",
      standard: "Standard",
      published: "Published",
      draft: "Draft",
      out_of_stock: "Out of Stock",
    },
  },
  hi: {
    brandTag: "कारीगर स्टूडियो",
    languageLabel: "भाषा",
    switchToBuyer: "खरीदार बाज़ार",
    backToLanding: "मुख्य पृष्ठ",
    nav: {
      dashboard: "डैशबोर्ड",
      products: "मेरे उत्पाद",
      studio: "AI इमेज स्टूडियो",
      pricing: "मूल्य सहायक",
      enquiries: "खरीदार पूछताछ",
      orders: "ऑर्डर प्रबंधन",
      messages: "संदेश",
      profile: "व्यापार प्रोफ़ाइल",
    },
    actions: {
      addNewProduct: "नया उत्पाद जोड़ें",
      createCatalogue: "AI वॉइस कैटलॉग",
      enhanceImage: "AI स्टूडियो खोलें",
      calculatePrice: "मूल्य सहायक",
      viewEnquiries: "पूछताछ देखें",
      save: "बदलाव सहेजें",
      saving: "सहेजा जा रहा है...",
      saved: "सहेजा गया",
      cancel: "रद्द करें",
      close: "बंद करें",
      edit: "संपादित करें",
      delete: "हटाएं",
      undo: "वापस लें",
      view: "विवरण देखें",
      publish: "प्रकाशित करें",
      unpublish: "अप्रकाशित करें",
      duplicate: "कॉपी बनाएं",
      exportGem: "JSON निर्यात",
      search: "खोजें",
      clearFilters: "फ़िल्टर हटाएं",
      send: "भेजें",
    },
    dashboard: {
      welcomePrefix: "नमस्ते",
      welcomeSubtitle: "कैटलॉग बनाने, उचित मूल्य तय करने और B2B ऑर्डर संभालने के लिए आपका AI व्यापार प्रबंधक।",
      listenWelcome: "सुनें",
      totalProducts: "कुल उत्पाद",
      publishedProducts: "प्रकाशित उत्पाद",
      pendingEnquiries: "लंबित पूछताछ",
      activeOrders: "सक्रिय ऑर्डर",
      salesOverview: "बिक्री का सारांश",
      monthlyRevenue: "मासिक आय",
      completedOrders: "पूरे हुए ऑर्डर",
      avgOrderValue: "औसत ऑर्डर मूल्य",
      quickActionsTitle: "AI व्यापार सहायक",
      quickActionsSubtitle: "प्रोडक्ट फोटो साफ करें, अपनी भाषा में बोलकर हिंदी-अंग्रेजी कैटलॉग बनाएं, या सही थोक कीमत निकालें।",
      recentProducts: "हाल के उत्पाद",
      recentEnquiries: "ताज़ा खरीदार पूछताछ",
      aiRecommendations: "AI सुझाव",
      viewAll: "सभी देखें",
      noProductsYet: "अभी कोई उत्पाद नहीं है। पहला उत्पाद जोड़ने के लिए AI कैटलॉग का उपयोग करें।",
      noEnquiriesYet: "अभी कोई पूछताछ नहीं आई है। उत्पाद प्रकाशित करने पर खरीदार संपर्क करेंगे।",
      recPublishDrafts: "ड्राफ्ट उत्पाद तैयार हैं। B2B खरीदारों तक पहुँचने के लिए उन्हें प्रकाशित करें।",
      recLowStock: "उत्पादों का स्टॉक कम (5 या उससे कम) है। कृपया इन्वेंटरी अपडेट करें।",
      recPendingEnquiries: "खरीदार पूछताछ आपके जवाब या कोटेशन की प्रतीक्षा में हैं।",
      recEnhancePhotos: "AI इमेज स्टूडियो से अपने उत्पादों की फोटो को पेशेवर बैकग्राउंड दें।",
      recAllGreat: "आपका कैटलॉग बढ़िया चल रहा है। खरीदारों के संदेशों का जल्दी जवाब देते रहें।",
      illustrativeNote: "आंकड़े वर्तमान कार्यक्षेत्र रिकॉर्ड पर आधारित हैं।",
    },
    products: {
      title: "उत्पाद और इन्वेंटरी",
      subtitle: "अपने हस्तनिर्मित उत्पाद, स्टॉक मात्रा और थोक कीमतें प्रबंधित करें।",
      searchPlaceholder: "उत्पाद का नाम, सामग्री या टैग खोजें...",
      allCategories: "सभी श्रेणियाँ",
      allStatuses: "सभी स्थितियाँ",
      publishedOnly: "प्रकाशित",
      draftsOnly: "ड्राफ्ट",
      outOfStockOnly: "स्टॉक खत्म",
      stockLabel: "उपलब्ध मात्रा",
      moqLabel: "न्यूनतम ऑर्डर",
      sellingPrice: "विक्रय मूल्य",
      wholesalePrice: "थोक मूल्य",
      materialLabel: "सामग्री",
      noProductsTitle: "कोई उत्पाद नहीं मिला",
      noProductsDesc: "AI वॉइस कैटलॉग से नया उत्पाद जोड़ें या खोज फ़िल्टर बदलें।",
      removedToast: "उत्पाद हटाया गया",
      editProductTitle: "उत्पाद विवरण संपादित करें",
      productDetailsTitle: "उत्पाद का पूरा विवरण",
      titleEn: "उत्पाद का नाम (अंग्रेजी)",
      titleHi: "उत्पाद का नाम (हिंदी)",
      descEn: "विवरण (अंग्रेजी)",
      descHi: "विवरण (हिंदी)",
      category: "श्रेणी",
      materials: "सामग्री (कॉमा से अलग करें)",
      dimensions: "आकार / माप",
      availableQty: "उपलब्ध मात्रा (स्टॉक)",
      minOrderQty: "न्यूनतम ऑर्डर मात्रा (MOQ)",
      updateSuccess: "उत्पाद सफलतापूर्वक अपडेट हो गया।",
      validationRequired: "उत्पाद का नाम और सही कीमत आवश्यक है।",
    },
    studio: {
      eyebrow: "AI उत्पाद फोटोग्राफी",
      title: "AI इमेज स्टूडियो",
      subtitle: "अपने शिल्प के असली रंग, कढ़ाई और बनावट को सुरक्षित रखते हुए बैकग्राउंड साफ करें और रोशनी सुधारें।",
      uploadPhoto: "फोटो अपलोड करें",
      openCamera: "कैमरा खोलें",
      capturePhoto: "फोटो खींचें",
      closeCamera: "कैमरा बंद करें",
      cameraError: "इस डिवाइस पर कैमरा उपलब्ध नहीं है या अनुमति नहीं मिली। कृपया फोटो अपलोड करें।",
      uploadedImages: "अपलोड की गई फोटो",
      presets: "स्टूडियो प्रीसेट",
      catalogImages: "आपके उत्पाद की फोटो",
      beforeLabel: "पहले · मूल फोटो",
      afterLabel: "बाद में · AI बेहतर फोटो",
      sideBySide: "आमने-सामने",
      sliderView: "स्लाइडर",
      processing: "सुधार हो रहा है...",
      editImageBtn: "फोटो संपादित करें",
      applyChanges: "बदलाव लागू करें",
      resetEdits: "रीसेट करें",
      regenerate: "दोबारा सुधारें",
      saveEnhanced: "सुधरी फोटो डाउनलोड करें",
      useForListing: "उत्पाद सूची में उपयोग करें",
      aiAnalyzeBtn: "AI गुणवत्ता जांच",
      analyzing: "जांच हो रही है...",
      aiUnavailableTitle: "लाइव Gemini विज़न सेवा कॉन्फ़िगर नहीं है",
      aiUnavailableDesc: "सर्वर पर GEMINI_API_KEY सेट नहीं है। ऑन-डिवाइस स्टूडियो सुधार (बैकग्राउंड, रोशनी, क्रॉप, रोटेट) काम कर रहा है।",
      cropAspect: "क्रॉप और अनुपात",
      rotateLabel: "घुमाएं (रोटेट)",
      rotateLeft: "बाएँ -90°",
      rotateRight: "दाएँ +90°",
      brightness: "चमक (Brightness)",
      contrast: "कंट्रास्ट (Contrast)",
      saturation: "रंग गहराई",
      backgroundLabel: "स्टूडियो बैकग्राउंड",
      removeBgToggle: "बैकग्राउंड साफ करें",
      bgOriginal: "मूल रखें",
      bgWhite: "शुद्ध सफेद",
      bgStone: "हल्का स्टोन",
      bgLinen: "कपड़ा टोन",
      bgIce: "स्टूडियो आइस",
      aiFeedbackTitle: "AI फोटोग्राफी सुझाव",
      lighting: "रोशनी",
      framing: "फ्रेमिंग",
      background: "बैकग्राउंड",
      recommendedBackdrop: "सुझाया गया बैकग्राउंड",
      savedToast: "सुधरी हुई फोटो डाउनलोड हो गई! आपकी मूल फोटो सुरक्षित है।",
      preserveNotice: "मूल शिल्प का आकार, रंग, बुनाई और कढ़ाई पूरी तरह सुरक्षित रहती है।",
    },
    pricing: {
      eyebrow: "पारदर्शी मूल्य बुद्धिमत्ता",
      title: "AI डायनामिक मूल्य सहायक",
      subtitle: "कच्चे माल, मेहनत और खर्च के आधार पर उचित विक्रय और थोक मूल्य तय करें।",
      selectProduct: "उत्पाद चुनें",
      customProduct: "नई गणना (कस्टम)",
      rawMaterialCost: "कच्चे माल का खर्च (₹)",
      laborCostPerHour: "प्रति घंटे मेहनत दर (₹)",
      manufacturingHours: "बनाने का समय (घंटे)",
      manufacturingExpenses: "अन्य निर्माण खर्च (₹)",
      packagingCost: "पैकिंग खर्च (₹)",
      transportCost: "परिवहन खर्च (₹)",
      desiredMargin: "वांछित लाभ मार्जिन (%)",
      moqLabel: "न्यूनतम ऑर्डर (MOQ)",
      totalProductionCost: "कुल उत्पादन लागत",
      calculateBtn: "उचित मूल्य की गणना करें",
      suggestedSellingPrice: "सुझाया गया विक्रय मूल्य",
      wholesalePriceLabel: "सुझाया गया थोक मूल्य",
      estimatedProfit: "अनुमानित लाभ / पीस",
      profitMarginLabel: "लाभ मार्जिन",
      fairRangeLabel: "बाज़ार संदर्भ सीमा",
      breakdownTitle: "लागत और लाभ का विवरण",
      material: "सामग्री",
      labor: "मेहनत",
      expensesPackShip: "निर्माण/पैकिंग",
      profit: "अनुमानित लाभ",
      bulkDiscountsTitle: "थोक छूट सुझाव",
      unitsPlus: "पीस+",
      explanationTitle: "यह कीमत कैसे तय हुई",
      comparablesTitle: "मिलते-जुलते शिल्प उत्पाद (संदर्भ डेटा)",
      readyTitle: "कीमत जानने के लिए लागत दर्ज करें",
      readyDesc: "सभी गणनाएँ पारदर्शी हैं। अंतिम कीमत हमेशा आप तय करते हैं।",
      finalSellingPrice: "आपकी अंतिम विक्रय कीमत (₹)",
      savePriceBtn: "उत्पाद में कीमत सहेजें",
      priceSaved: "कीमत सहेजी गई",
    },
    enquiries: {
      title: "B2B खरीदार पूछताछ",
      subtitle: "थोक खरीद अनुरोध देखें, कोटेशन भेजें और स्वीकृत पूछताछ को ऑर्डर में बदलें।",
      all: "सभी पूछताछ",
      new: "नई",
      countered: "कोटेशन भेजा",
      accepted: "स्वीकृत",
      declined: "अस्वीकृत",
      buyerLabel: "खरीदार / कंपनी",
      productLabel: "मांगा गया उत्पाद",
      qtyLabel: "मात्रा",
      dateLabel: "पूछताछ तिथि",
      offeredPrice: "प्रस्तावित मूल्य",
      totalValue: "कुल मूल्य",
      respondBtn: "कोटेशन भेजें",
      sendQuotation: "कोटेशन भेजें",
      acceptBtn: "स्वीकार करें और ऑर्डर बनाएं",
      rejectBtn: "अस्वीकार करें",
      convertToOrder: "ऑर्डर में बदला गया",
      counterModalTitle: "B2B कोटेशन भेजें",
      counterPriceLabel: "प्रस्तावित कीमत / पीस (₹)",
      timelineDaysLabel: "तैयार करने के दिन",
      notePlaceholder: "पैकिंग, डिलीवरी या कस्टमाइज़ेशन के बारे में लिखें...",
      sendOfferBtn: "कोटेशन भेजें",
      emptyTitle: "इस श्रेणी में कोई पूछताछ नहीं है",
      emptyDesc: "जब B2B खरीदार आपके उत्पादों के लिए कोटेशन मांगेंगे, वे यहाँ दिखेंगे।",
    },
    orders: {
      title: "ऑर्डर प्रबंधन",
      subtitle: "पुष्ट B2B ऑर्डर की स्थिति को निर्माण से डिस्पैच और पूर्ण होने तक ट्रैक करें।",
      all: "सभी ऑर्डर",
      pending: "लंबित",
      processing: "निर्माण में",
      dispatched: "भेजा गया",
      completed: "पूर्ण",
      orderNumber: "ऑर्डर नंबर",
      buyerOrg: "खरीदार संस्था",
      deliveryLocation: "डिलीवरी स्थान",
      markProcessing: "निर्माण शुरू करें",
      markDispatched: "डिस्पैच चिह्नित करें",
      markCompleted: "पूर्ण चिह्नित करें",
      emptyTitle: "इस चरण में कोई ऑर्डर नहीं है",
      emptyDesc: "स्वीकृत खरीदार पूछताछ यहाँ पक्के ऑर्डर के रूप में दिखाई देंगी।",
    },
    messages: {
      title: "खरीदार बातचीत",
      subtitle: "त्वरित भाषा अनुवाद के साथ सीधा B2B संवाद।",
      empty: "अभी कोई संदेश नहीं है।",
      translate: "अनुवाद करें",
      translating: "अनुवाद हो रहा है...",
      placeholder: "अपनी भाषा में उत्तर लिखें...",
      translationUnavailable: "लाइव अनुवाद के लिए सर्वर पर GEMINI_API_KEY आवश्यक है।",
    },
    profile: {
      title: "कारीगर व्यापार प्रोफ़ाइल",
      subtitle: "खरीदारों को दिखने वाली आपकी व्यापारिक पहचान, शिल्प विशेषज्ञता और उत्पादन क्षमता।",
      businessName: "कारीगर / व्यापार का नाम",
      artisanName: "मुख्य कारीगर का नाम",
      photoLogo: "व्यापार फोटो या लोगो",
      uploadLogo: "फोटो बदलें",
      locationCluster: "शहर / शिल्प क्लस्टर",
      stateLabel: "राज्य",
      craftSpecialisation: "शिल्प विशेषज्ञता",
      yearsExperience: "अनुभव (वर्ष)",
      productsManufactured: "निर्मित उत्पाद",
      productionCapacity: "मासिक उत्पादन क्षमता",
      contactInfo: "संपर्क जानकारी",
      certifications: "प्रमाणपत्र (GI टैग / हैंडलूम मार्क)",
      bioLabel: "व्यापार विवरण और कहानी",
      saveProfile: "प्रोफ़ाइल सहेजें",
      profileSaved: "व्यापार प्रोफ़ाइल सहेजी गई!",
    },
    statuses: {
      new: "नई पूछताछ",
      countered: "कोटेशन भेजा",
      accepted: "स्वीकृत",
      declined: "अस्वीकृत",
      confirmed: "लंबित",
      in_production: "निर्माण में",
      shipped: "भेजा गया",
      completed: "पूर्ण",
      verified: "सत्यापित",
      pending: "समीक्षाधीन",
      standard: "सामान्य",
      published: "प्रकाशित",
      draft: "ड्राफ्ट",
      out_of_stock: "स्टॉक खत्म",
    },
  },
  gu: {
    brandTag: "કારીગર સ્ટુડિયો",
    languageLabel: "ભાષા",
    switchToBuyer: "ખરીદદાર બજાર",
    backToLanding: "મુખ્ય પૃષ્ઠ",
    nav: {
      dashboard: "ડેશબોર્ડ",
      products: "મારા ઉત્પાદનો",
      studio: "AI ઇમેજ સ્ટુડિયો",
      pricing: "ભાવ સહાયક",
      enquiries: "ખરીદદાર પૂછપરછ",
      orders: "ઓર્ડર વ્યવસ્થાપન",
      messages: "સંદેશાઓ",
      profile: "વ્યવસાય પ્રોફાઇલ",
    },
    actions: {
      addNewProduct: "નવું ઉત્પાદન ઉમેરો",
      createCatalogue: "AI વૉઇસ કેટલોગ",
      enhanceImage: "AI સ્ટુડિયો ખોલો",
      calculatePrice: "ભાવ સહાયક",
      viewEnquiries: "પૂછપરછ જુઓ",
      save: "ફેરફારો સાચવો",
      saving: "સાચવી રહ્યું છે...",
      saved: "સાચવેલ",
      cancel: "રદ કરો",
      close: "બંધ કરો",
      edit: "સંપાદિત કરો",
      delete: "દૂર કરો",
      undo: "પાછું લાવો",
      view: "વિગતો જુઓ",
      publish: "પ્રકાશિત કરો",
      unpublish: "અપ્રકાશિત કરો",
      duplicate: "નકલ બનાવો",
      exportGem: "JSON નિકાસ",
      search: "શોધો",
      clearFilters: "ફિલ્ટર સાફ કરો",
      send: "મોકલો",
    },
    dashboard: {
      welcomePrefix: "નમસ્તે",
      welcomeSubtitle: "કેટલોગ બનાવવા, યોગ્ય ભાવ નક્કી કરવા અને B2B ઓર્ડર સંભાળવા માટે તમારું AI બિઝનેસ મેનેજર.",
      listenWelcome: "સાંભળો",
      totalProducts: "કુલ ઉત્પાદનો",
      publishedProducts: "પ્રકાશિત ઉત્પાદનો",
      pendingEnquiries: "બાકી પૂછપરછ",
      activeOrders: "સક્રિય ઓર્ડર",
      salesOverview: "વેચાણ સારાંશ",
      monthlyRevenue: "માસિક આવક",
      completedOrders: "પૂર્ણ ઓર્ડર",
      avgOrderValue: "સરેરાશ ઓર્ડર મૂલ્ય",
      quickActionsTitle: "AI બિઝનેસ સહાયક",
      quickActionsSubtitle: "પ્રોડક્ટ ફોટો સાફ કરો, તમારી ભાષામાં બોલીને કેટલોગ બનાવો અથવા યોગ્ય જથ્થાબંધ ભાવ ગણો.",
      recentProducts: "તાજેતરના ઉત્પાદનો",
      recentEnquiries: "તાજેતરની ખરીદદાર પૂછપરછ",
      aiRecommendations: "AI ભલામણો",
      viewAll: "બધું જુઓ",
      noProductsYet: "હજુ સુધી કોઈ ઉત્પાદન નથી. પ્રથમ ઉત્પાદન ઉમેરવા AI કેટલોગનો ઉપયોગ કરો.",
      noEnquiriesYet: "હજુ સુધી કોઈ પૂછપરછ નથી. પ્રકાશિત ઉત્પાદનો B2B ખરીદદારોને દેખાશે.",
      recPublishDrafts: "ડ્રાફ્ટ ઉત્પાદનો તૈયાર છે. B2B ખરીદદારો સુધી પહોંચવા માટે તેમને પ્રકાશિત કરો.",
      recLowStock: "ઉત્પાદનોમાં ઓછો સ્ટોક (5 કે તેથી ઓછો) છે. કૃપા કરીને સ્ટોક અપડેટ કરો.",
      recPendingEnquiries: "ખરીદદાર પૂછપરછ તમારા જવાબ અથવા ક્વોટેશનની રાહ જોઈ રહી છે.",
      recEnhancePhotos: "AI ઇમેજ સ્ટુડિયોથી તમારા ઉત્પાદનના ફોટાને પ્રોફેશનલ બેકગ્રાઉન્ડ આપો.",
      recAllGreat: "તમારું કેટલોગ સરસ રીતે ચાલી રહ્યું છે. ખરીદદારોની પૂછપરછનો ઝડપથી જવાબ આપતા રહો.",
      illustrativeNote: "આંકડા વર્તમાન વર્કસ્પેસ રેકોર્ડ દર્શાવે છે.",
    },
    products: {
      title: "ઉત્પાદનો અને સ્ટોક",
      subtitle: "તમારા હસ્તકલા કેટલોગ, ઉપલબ્ધ સ્ટોક અને જથ્થાબંધ ભાવનું સંચાલન કરો.",
      searchPlaceholder: "ઉત્પાદનનું નામ, સામગ્રી અથવા ટૅગ શોધો...",
      allCategories: "બધી શ્રેણીઓ",
      allStatuses: "બધી સ્થિતિ",
      publishedOnly: "પ્રકાશિત",
      draftsOnly: "ડ્રાફ્ટ",
      outOfStockOnly: "સ્ટોક પૂરો",
      stockLabel: "ઉપલબ્ધ જથ્થો",
      moqLabel: "ન્યૂનતમ ઓર્ડર",
      sellingPrice: "વેચાણ કિંમત",
      wholesalePrice: "જથ્થાબંધ ભાવ",
      materialLabel: "સામગ્રી",
      noProductsTitle: "કોઈ ઉત્પાદન મળ્યું નથી",
      noProductsDesc: "AI વૉઇસ કેટલોગથી નવું ઉત્પાદન ઉમેરો અથવા શોધ ફિલ્ટર બદલો.",
      removedToast: "ઉત્પાદન દૂર કર્યું",
      editProductTitle: "ઉત્પાદન વિગતો સંપાદિત કરો",
      productDetailsTitle: "ઉત્પાદન વિગતો",
      titleEn: "ઉત્પાદનનું નામ (English)",
      titleHi: "ઉત્પાદનનું નામ (हिन्दी)",
      descEn: "વર્ણન (English)",
      descHi: "વર્ણન (हिन्दी)",
      category: "શ્રેણી",
      materials: "સામગ્રી (કોમાથી અલગ)",
      dimensions: "માપ / કદ",
      availableQty: "ઉપલબ્ધ જથ્થો (સ્ટોક)",
      minOrderQty: "ન્યૂનતમ ઓર્ડર જથ્થો (MOQ)",
      updateSuccess: "ઉત્પાદન સફળતાપૂર્વક અપડેટ થયું.",
      validationRequired: "ઉત્પાદનનું નામ અને યોગ્ય કિંમત જરૂરી છે.",
    },
    studio: {
      eyebrow: "AI પ્રોડક્ટ ફોટોગ્રાફી",
      title: "AI ઇમેજ સ્ટુડિયો",
      subtitle: "તમારી હસ્તકલાના મૂળ રંગ, ભરતકામ અને ડિઝાઇન જાળવી રાખીને બેકગ્રાઉન્ડ સાફ કરો અને પ્રકાશ સુધારો.",
      uploadPhoto: "ફોટો અપલોડ કરો",
      openCamera: "કેમેરા વાપરો",
      capturePhoto: "ફોટો પાડો",
      closeCamera: "કેમેરા બંધ કરો",
      cameraError: "આ ઉપકરણ પર કેમેરા ઉપલબ્ધ નથી અથવા પરવાનગી નથી. કૃપા કરીને ફોટો અપલોડ કરો.",
      uploadedImages: "અપલોડ કરેલા ફોટા",
      presets: "સ્ટુડિયો પ્રીસેટ્સ",
      catalogImages: "તમારા ઉત્પાદનના ફોટા",
      beforeLabel: "પહેલાં · મૂળ ફોટો",
      afterLabel: "પછી · AI સુધારેલ ફોટો",
      sideBySide: "બાજુ-બાજુમાં",
      sliderView: "સ્લાઇડર",
      processing: "સુધારો ચાલુ છે...",
      editImageBtn: "ફોટો સંપાદિત કરો",
      applyChanges: "ફેરફારો લાગુ કરો",
      resetEdits: "રીસેટ કરો",
      regenerate: "ફરીથી સુધારો",
      saveEnhanced: "સુધારેલો ફોટો સાચવો",
      useForListing: "ઉત્પાદન લિસ્ટિંગ માટે વાપરો",
      aiAnalyzeBtn: "AI ગુણવત્તા તપાસ",
      analyzing: "તપાસ ચાલુ છે...",
      aiUnavailableTitle: "લાઇવ Gemini વિઝન સેવા ગોઠવેલ નથી",
      aiUnavailableDesc: "સર્વર પર GEMINI_API_KEY સેટ નથી. ઓન-ડિવાઇસ સ્ટુડિયો સુધારો (બેકગ્રાઉન્ડ, પ્રકાશ, ક્રોપ, રોટેટ) સામાન્ય રીતે કામ કરે છે.",
      cropAspect: "ક્રોપ અને પ્રમાણ",
      rotateLabel: "ફેરવો (રોટેટ)",
      rotateLeft: "ડાબે -90°",
      rotateRight: "જમણે +90°",
      brightness: "તેજ (Brightness)",
      contrast: "કોન્ટ્રાસ્ટ",
      saturation: "રંગની ઊંડાઈ",
      backgroundLabel: "સ્ટુડિયો બેકગ્રાઉન્ડ",
      removeBgToggle: "બેકગ્રાઉન્ડ સાફ કરો",
      bgOriginal: "મૂળ રાખો",
      bgWhite: "શુદ્ધ સફેદ",
      bgStone: "હળવો સ્ટોન",
      bgLinen: "કાપડ ટોન",
      bgIce: "સ્ટુડિયો આઇસ",
      aiFeedbackTitle: "AI ફોટોગ્રાફી સૂચનો",
      lighting: "પ્રકાશ",
      framing: "ફ્રેમિંગ",
      background: "બેકગ્રાઉન્ડ",
      recommendedBackdrop: "ભલામણ કરેલ બેકગ્રાઉન્ડ",
      savedToast: "સુધારેલો ફોટો ડાઉનલોડ થયો! તમારો મૂળ ફોટો સુરક્ષિત છે.",
      preserveNotice: "મૂળ હસ્તકલાનો આકાર, રંગ, વણાટ અને ભરતકામ સંપૂર્ણપણે જળવાઈ રહે છે.",
    },
    pricing: {
      eyebrow: "પારદર્શક ભાવ બુદ્ધિમત્તા",
      title: "AI ડાયનેમિક ભાવ સહાયક",
      subtitle: "કાચા માલ, મહેનત અને ખર્ચના આધારે યોગ્ય વેચાણ અને જથ્થાબંધ ભાવ નક્કી કરો.",
      selectProduct: "ઉત્પાદન પસંદ કરો",
      customProduct: "નવી ગણતરી (કસ્ટમ)",
      rawMaterialCost: "કાચા માલનો ખર્ચ (₹)",
      laborCostPerHour: "મહેનત દર / કલાક (₹)",
      manufacturingHours: "બનાવવાનો સમય (કલાક)",
      manufacturingExpenses: "અન્ય ઉત્પાદન ખર્ચ (₹)",
      packagingCost: "પેકિંગ ખર્ચ (₹)",
      transportCost: "પરિવહન ખર્ચ (₹)",
      desiredMargin: "અપેક્ષિત નફો (%)",
      moqLabel: "ન્યૂનતમ ઓર્ડર (MOQ)",
      totalProductionCost: "કુલ ઉત્પાદન ખર્ચ",
      calculateBtn: "યોગ્ય ભાવની ગણતરી કરો",
      suggestedSellingPrice: "સૂચવેલ વેચાણ કિંમત",
      wholesalePriceLabel: "સૂચવેલ જથ્થાબંધ ભાવ",
      estimatedProfit: "અંદાજિત નફો / નંગ",
      profitMarginLabel: "નફાનું માર્જિન",
      fairRangeLabel: "બજાર સંદર્ભ રેન્જ",
      breakdownTitle: "ખર્ચ અને નફાની પારદર્શક વિગત",
      material: "સામગ્રી",
      labor: "મહેનત",
      expensesPackShip: "ખર્ચ/પેકિંગ",
      profit: "અંદાજિત નફો",
      bulkDiscountsTitle: "જથ્થાબંધ ડિસ્કાઉન્ટ સૂચનો",
      unitsPlus: "નંગ+",
      explanationTitle: "આ ભાવ કેવી રીતે નક્કી થયો",
      comparablesTitle: "સમાન હસ્તકલા ઉત્પાદનો (સંદર્ભ ડેટા)",
      readyTitle: "ગણતરી માટે તમારો ખર્ચ દાખલ કરો",
      readyDesc: "બધી ગણતરી પારદર્શક છે. અંતિમ ભાવ હંમેશા તમે નક્કી કરો છો.",
      finalSellingPrice: "તમારી અંતિમ વેચાણ કિંમત (₹)",
      savePriceBtn: "ઉત્પાદનમાં ભાવ સાચવો",
      priceSaved: "ભાવ સાચવેલ",
    },
    enquiries: {
      title: "B2B ખરીદદાર પૂછપરછ",
      subtitle: "જથ્થાબંધ ખરીદીની વિનંતીઓ જુઓ, ક્વોટેશન મોકલો અને સ્વીકૃત પૂછપરછને ઓર્ડરમાં ફેરવો.",
      all: "બધી પૂછપરછ",
      new: "નવી",
      countered: "ક્વોટેશન મોકલેલ",
      accepted: "સ્વીકૃત",
      declined: "નકારાયેલ",
      buyerLabel: "ખરીદદાર / વ્યવસાય",
      productLabel: "માગેલું ઉત્પાદન",
      qtyLabel: "જથ્થો",
      dateLabel: "પૂછપરછ તારીખ",
      offeredPrice: "માગેલ ભાવ",
      totalValue: "કુલ મૂલ્ય",
      respondBtn: "ક્વોટેશન મોકલો",
      sendQuotation: "ક્વોટેશન મોકલો",
      acceptBtn: "સ્વીકારો અને ઓર્ડર બનાવો",
      rejectBtn: "નકારો",
      convertToOrder: "ઓર્ડરમાં રૂપાંતરિત",
      counterModalTitle: "B2B ક્વોટેશન મોકલો",
      counterPriceLabel: "આપેલ ભાવ / નંગ (₹)",
      timelineDaysLabel: "તૈયાર કરવાના દિવસો",
      notePlaceholder: "પેકિંગ, ડિલિવરી અથવા કસ્ટમાઇઝેશન નોંધ ઉમેરો...",
      sendOfferBtn: "ક્વોટેશન મોકલો",
      emptyTitle: "આ વિભાગમાં કોઈ પૂછપરછ નથી",
      emptyDesc: "જ્યારે B2B ખરીદદારો તમારા ઉત્પાદનો માટે ભાવ પૂછશે, ત્યારે તે અહીં દેખાશે.",
    },
    orders: {
      title: "ઓર્ડર વ્યવસ્થાપન",
      subtitle: "પાકા થયેલા B2B ઓર્ડરને ઉત્પાદનથી ડિસ્પેચ અને પૂર્ણ થવા સુધી ટ્રેક કરો.",
      all: "બધા ઓર્ડર",
      pending: "બાકી",
      processing: "પ્રક્રિયામાં",
      dispatched: "મોકલેલ",
      completed: "પૂર્ણ",
      orderNumber: "ઓર્ડર નં.",
      buyerOrg: "ખરીદદાર સંસ્થા",
      deliveryLocation: "ડિલિવરી સ્થળ",
      markProcessing: "પ્રક્રિયા શરૂ કરો",
      markDispatched: "મોકલેલ તરીકે ચિહ્નિત કરો",
      markCompleted: "પૂર્ણ તરીકે ચિહ્નિત કરો",
      emptyTitle: "આ તબક્કામાં કોઈ ઓર્ડર નથી",
      emptyDesc: "સ્વીકૃત ખરીદદાર પૂછપરછ આપમેળે અહીં પાકા ઓર્ડર તરીકે દેખાશે.",
    },
    messages: {
      title: "ખરીદદાર વાતચીત",
      subtitle: "ત્વરિત ભાષા અનુવાદ સાથે સીધો B2B સંવાદ.",
      empty: "હજુ સુધી કોઈ સંદેશા નથી.",
      translate: "અનુવાદ કરો",
      translating: "અનુવાદ ચાલુ છે...",
      placeholder: "તમારી ભાષામાં જવાબ લખો...",
      translationUnavailable: "લાઇવ અનુવાદ માટે સર્વર પર GEMINI_API_KEY જરૂરી છે.",
    },
    profile: {
      title: "કારીગર વ્યવસાય પ્રોફાઇલ",
      subtitle: "B2B ખરીદદારોને દેખાતી તમારી વ્યવસાય ઓળખ, હસ્તકલા વિશેષતા અને ઉત્પાદન ક્ષમતા.",
      businessName: "કારીગર / વ્યવસાયનું નામ",
      artisanName: "મુખ્ય કારીગરનું નામ",
      photoLogo: "વ્યવસાય ફોટો અથવા લોગો",
      uploadLogo: "ફોટો બદલો",
      locationCluster: "શહેર / હસ્તકલા ક્લસ્ટર",
      stateLabel: "રાજ્ય",
      craftSpecialisation: "હસ્તકલા વિશેષતા",
      yearsExperience: "અનુભવ (વર્ષ)",
      productsManufactured: "બનાવેલ ઉત્પાદનો",
      productionCapacity: "માસિક ઉત્પાદન ક્ષમતા",
      contactInfo: "સંપર્ક માહિતી",
      certifications: "પ્રમાણપત્રો (GI ટૅગ / હેન્ડલૂમ માર્ક)",
      bioLabel: "વ્યવસાય વર્ણન અને વાર્તા",
      saveProfile: "વ્યવસાય પ્રોફાઇલ સાચવો",
      profileSaved: "વ્યવસાય પ્રોફાઇલ અપડેટ થઈ!",
    },
    statuses: {
      new: "નવી પૂછપરછ",
      countered: "ક્વોટેશન મોકલેલ",
      accepted: "સ્વીકૃત",
      declined: "નકારાયેલ",
      confirmed: "બાકી",
      in_production: "પ્રક્રિયામાં",
      shipped: "મોકલેલ",
      completed: "પૂર્ણ",
      verified: "ચકાસાયેલ",
      pending: "સમીક્ષા હેઠળ",
      standard: "સામાન્ય",
      published: "પ્રકાશિત",
      draft: "ડ્રાફ્ટ",
      out_of_stock: "સ્ટોક પૂરો",
    },
  },
};
