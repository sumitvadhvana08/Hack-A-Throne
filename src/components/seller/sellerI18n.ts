import type { CraftCategory, LanguageCode } from "../../types/index.ts";

export interface SellerCopy {
  brandTag: string;
  languageLabel: string;
  switchToBuyer: string;
  partnerAdmin: string;
  backToHome: string;
  nav: {
    dashboard: string;
    products: string;
    studio: string;
    pricing: string;
    enquiries: string;
    orders: string;
    messages: string;
    analytics: string;
    profile: string;
  };
  categories: Record<CraftCategory, string>;
  status: Record<string, string>;
  common: {
    addNewProduct: string;
    cancel: string;
    close: string;
    save: string;
    saved: string;
    edit: string;
    delete: string;
    apply: string;
    reset: string;
    undo: string;
    search: string;
    all: string;
    loading: string;
    units: string;
    perUnit: string;
    days: string;
    hours: string;
    noData: string;
    listen: string;
    stop: string;
    viewDetails: string;
    dismiss: string;
    confirmDelete: string;
    errorGeneric: string;
    successGeneric: string;
    illustrativeTag: string;
    aiActive: string;
    aiNotConfigured: string;
  };
  dashboard: {
    greeting: string;
    welcomeSub: string;
    welcomeVoice: string;
    kpis: {
      totalProducts: string;
      publishedProducts: string;
      pendingEnquiries: string;
      activeOrders: string;
      monthlySales: string;
      totalOrdersCompleted: string;
    };
    salesOverview: string;
    salesSubtitle: string;
    quickActions: string;
    qaCatalog: string;
    qaCatalogSub: string;
    qaStudio: string;
    qaStudioSub: string;
    qaPricing: string;
    qaPricingSub: string;
    qaEnquiries: string;
    qaEnquiriesSub: string;
    recentProducts: string;
    viewAll: string;
    recentEnquiries: string;
    aiTipsTitle: string;
    aiTipsSub: string;
    alertsTitle: string;
    alertsEmpty: string;
    noRecentProducts: string;
    noRecentEnquiries: string;
    tipUnpublished: string;
    tipPendingEnquiry: string;
    tipLowStock: string;
    tipStudioUpgrade: string;
  };
  products: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    allStatuses: string;
    publishedOnly: string;
    draftOnly: string;
    outOfStockOnly: string;
    gridView: string;
    listView: string;
    sellingPrice: string;
    wholesalePrice: string;
    material: string;
    stock: string;
    moq: string;
    publish: string;
    unpublish: string;
    duplicate: string;
    exportSchema: string;
    editProduct: string;
    emptyTitle: string;
    emptyDesc: string;
    removedToast: string;
    updatedToast: string;
    deletedToast: string;
    editModalTitle: string;
    titleEn: string;
    titleHi: string;
    descEn: string;
    descHi: string;
    materialsCsv: string;
    dimensions: string;
    productionDays: string;
    updateStock: string;
    saveChanges: string;
    exportModalTitle: string;
    detailsModalTitle: string;
    hsnLabel: string;
    gemLabel: string;
    originalVsEnhanced: string;
    originalLabel: string;
    enhancedLabel: string;
    validationTitleRequired: string;
    validationPricePositive: string;
    inStockBadge: string;
    lowStockBadge: string;
  };
  studio: {
    eyebrow: string;
    title: string;
    subtitle: string;
    uploadBtn: string;
    uploadMultipleHint: string;
    cameraBtn: string;
    captureBtn: string;
    cancelCamera: string;
    cameraError: string;
    galleryLabel: string;
    catalogPicker: string;
    beforeLabel: string;
    afterLabel: string;
    viewSideBySide: string;
    viewSlider: string;
    editImageBtn: string;
    closeEditorBtn: string;
    enhanceBtn: string;
    regenerateBtn: string;
    aiCheckBtn: string;
    resetBtn: string;
    undoBtn: string;
    applyChangesBtn: string;
    saveEnhancedBtn: string;
    downloadBtn: string;
    useForListingBtn: string;
    useForNewListingBtn: string;
    selectTargetProduct: string;
    attachSuccess: string;
    bgTitle: string;
    bgWhite: string;
    bgLinen: string;
    bgStone: string;
    bgIce: string;
    bgNone: string;
    bgCleanupToggle: string;
    bgPreserveNote: string;
    cropRatio: string;
    cropZoom: string;
    rotateLabel: string;
    rotateLeft: string;
    rotateRight: string;
    brightness: string;
    contrast: string;
    saturation: string;
    sharpness: string;
    processing: string;
    apiNoticeTitle: string;
    apiConfiguredNote: string;
    apiUnavailableNote: string;
    aiFeedbackTitle: string;
    noImageYet: string;
    export1080: string;
    export600: string;
    presetsTitle: string;
    presetCleanWhite: string;
    presetWarmLinen: string;
    presetSoftStone: string;
    presetSkyStudio: string;
    historyLabel: string;
    unsavedChanges: string;
    editsApplied: string;
    uploadValidation: string;
  };
  pricing: {
    eyebrow: string;
    title: string;
    subtitle: string;
    selectProduct: string;
    manualEntryOption: string;
    rawMaterialCost: string;
    laborCost: string;
    laborHours: string;
    hourlyRate: string;
    manufacturingExpenses: string;
    packagingCost: string;
    transportCost: string;
    desiredProfitMargin: string;
    minOrderQty: string;
    totalProductionCost: string;
    calculateBtn: string;
    calculating: string;
    suggestedSellingPrice: string;
    estimatedProfit: string;
    profitMargin: string;
    wholesalePrice: string;
    fairRange: string;
    costBreakdownTitle: string;
    materialShort: string;
    laborShort: string;
    mfgShort: string;
    packShipShort: string;
    profitShort: string;
    bulkTitle: string;
    bulkDiscountOff: string;
    explanationTitle: string;
    comparablesTitle: string;
    noComparables: string;
    finalPriceLabel: string;
    finalWholesaleLabel: string;
    savePriceBtn: string;
    savedPriceMsg: string;
    readyTitle: string;
    readyDesc: string;
    validationPositive: string;
  };
  enquiries: {
    title: string;
    subtitle: string;
    tabAll: string;
    tabNew: string;
    tabCountered: string;
    tabAccepted: string;
    tabDeclined: string;
    buyerLabel: string;
    requestedQty: string;
    requestedPrice: string;
    enquiryDate: string;
    totalValue: string;
    acceptBtn: string;
    convertToOrderBtn: string;
    sendQuoteBtn: string;
    rejectBtn: string;
    viewHistory: string;
    emptyTitle: string;
    emptyDesc: string;
    quoteModalTitle: string;
    quotePriceLabel: string;
    timelineLabel: string;
    noteLabel: string;
    notePlaceholder: string;
    sendOfferBtn: string;
    acceptedToast: string;
    rejectedToast: string;
    counterSentToast: string;
    defaultAcceptMsg: string;
    defaultDeclineMsg: string;
    yourResponse: string;
  };
  orders: {
    title: string;
    subtitle: string;
    tabAll: string;
    tabPending: string;
    tabProcessing: string;
    tabDispatched: string;
    tabCompleted: string;
    orderNumber: string;
    buyer: string;
    deliveryLocation: string;
    orderTotal: string;
    markProcessing: string;
    markDispatched: string;
    markCompleted: string;
    emptyTitle: string;
    emptyDesc: string;
    updatedToast: string;
  };
  messages: {
    title: string;
    subtitle: string;
    placeholder: string;
    sendBtn: string;
    translateBtn: string;
    translating: string;
    emptyText: string;
    youLabel: string;
    buyerLabel: string;
    translateUnavailable: string;
  };
  analytics: {
    title: string;
    subtitle: string;
    productViews: string;
    totalEnquiries: string;
    confirmedOrders: string;
    avgOrderValue: string;
    trendTitle: string;
    noRevenueData: string;
    categoryBreakdown: string;
  };
  profile: {
    title: string;
    subtitle: string;
    businessName: string;
    artisanName: string;
    locationLabel: string;
    stateLabel: string;
    craftSpecialisation: string;
    businessDesc: string;
    yearsExperience: string;
    productsManufactured: string;
    productionCapacity: string;
    contactPhone: string;
    certifications: string;
    certificationsPlaceholder: string;
    avatarUpload: string;
    saveBtn: string;
    savedToast: string;
    validationNameRequired: string;
    privacyNote: string;
  };
  wizard: {
    title: string;
    steps: {
      photo: string;
      voice: string;
      price: string;
      publish: string;
    };
    openCamera: string;
    capturePhoto: string;
    uploadPhoto: string;
    useSample: string;
    before: string;
    after: string;
    backdropWhite: string;
    backdropStone: string;
    backdropLinen: string;
    backdropIce: string;
    styleTitle: string;
    styleStudio: string;
    styleStudioSub: string;
    styleLifestyle: string;
    styleLifestyleSub: string;
    styleAuto: string;
    styleAutoSub: string;
    enhanceBtnLabel: string;
    progressUnderstanding: string;
    progressSettingUp: string;
    progressTaking: string;
    progressChecking: string;
    badgeAiStudio: string;
    badgeAiScene: string;
    badgeAiCutout: string;
    badgeBasic: string;
    checkSimilarity: string;
    aiSceneSellerWarning: string;
    lifestyleCaption: string;
    lifestyleThumbLabel: string;
    primaryThumbLabel: string;
    addToGallery: string;
    addedToGallery: string;
    tryAgain: string;
    useOriginal: string;
    categoryMismatchPrompt: string;
    switchBtn: string;
    warnLowConfidence: string;
    warnLifestyleRejected: string;
    warnAiRejectedCutout: string;
    rateLimitCountdown: string;
    galleryNoteStep4: string;
    analyzePhoto: string;
    export1080: string;
    next: string;
    back: string;
    close: string;
    voiceHeading: string;
    voiceLanguageHint: string;
    recordStart: string;
    recordStop: string;
    recordingNow: string;
    transcribing: string;
    speechLiveHint: string;
    speechFallbackHint: string;
    sampleVoice: string;
    transcriptLabel: string;
    transcriptPlaceholder: string;
    generateListing: string;
    generating: string;
    honestyNote: string;
    titleEnLabel: string;
    titleHiLabel: string;
    descEnLabel: string;
    descHiLabel: string;
    materialsLabel: string;
    tagsLabel: string;
    dimensionsLabel: string;
    techniqueLabel: string;
    hsnLabel: string;
    gemLabel: string;
    rawMaterialCost: string;
    laborHours: string;
    hourlyRate: string;
    manufacturingExpenses: string;
    packagingCost: string;
    transportCost: string;
    calculatePrice: string;
    suggestedPrice: string;
    wholesaleSuggested: string;
    fairRange: string;
    acceptSuggested: string;
    yourFinalPrice: string;
    yourWholesalePrice: string;
    stockQty: string;
    moqQty: string;
    productionDays: string;
    publishNow: string;
    saveDraft: string;
    publishSuccess: string;
    guidanceHoldSteady: string;
    guidanceMoreLight: string;
    guidanceCenter: string;
    guidanceReady: string;
    sampleTranscript: string;
    micBlocked: string;
    cameraBlocked: string;
    noInventedWarning: string;
    liveSpeechActive: string;
    editBeforeSave: string;
  };
}

export const SELLER_I18N: Record<LanguageCode, SellerCopy> = {
  en: {
    brandTag: "Artisan Studio",
    languageLabel: "Language",
    switchToBuyer: "Buyer Marketplace",
    partnerAdmin: "Admin Console",
    backToHome: "Back to Home",
    nav: {
      dashboard: "Dashboard",
      products: "My Products",
      studio: "AI Image Studio",
      pricing: "Pricing Assistant",
      enquiries: "Buyer Enquiries",
      orders: "Orders",
      messages: "Messages",
      analytics: "Analytics",
      profile: "Business Profile",
    },
    categories: {
      textile: "Textiles & Handloom",
      pottery: "Pottery & Ceramics",
      metalwork: "Metalwork & Brass",
      wood: "Wood Carving",
      jewelry: "Craft Jewelry",
    },
    status: {
      new: "New Enquiry",
      countered: "Quotation Sent",
      accepted: "Accepted",
      declined: "Rejected",
      confirmed: "Pending",
      in_production: "Processing",
      shipped: "Dispatched",
      completed: "Completed",
      published: "Published",
      draft: "Draft",
      out_of_stock: "Out of Stock",
      queued_offline: "Saved Locally",
      verified: "Verified",
      pending: "Pending Review",
      standard: "Standard",
    },
    common: {
      addNewProduct: "Add New Product",
      cancel: "Cancel",
      close: "Close",
      save: "Save",
      saved: "Saved",
      edit: "Edit",
      delete: "Delete",
      apply: "Apply Changes",
      reset: "Reset",
      undo: "Undo",
      search: "Search",
      all: "All",
      loading: "Loading...",
      units: "units",
      perUnit: "/ unit",
      days: "days",
      hours: "hrs",
      noData: "No data available",
      listen: "Listen",
      stop: "Stop",
      viewDetails: "View Details",
      dismiss: "Dismiss",
      confirmDelete: "Remove this product from your catalog?",
      errorGeneric: "Something went wrong. Please try again.",
      successGeneric: "Updated successfully.",
      illustrativeTag: "Illustrative data",
      aiActive: "AI Connected",
      aiNotConfigured: "AI Key Missing",
    },
    dashboard: {
      greeting: "Namaste",
      welcomeSub: "Your private digital business manager for cataloging, fair pricing, and B2B buyer linkage.",
      welcomeVoice: "Welcome to your Artisan Studio. Upload a product photo, speak in your language, and connect directly with B2B buyers.",
      kpis: {
        totalProducts: "Total Products",
        publishedProducts: "Published Products",
        pendingEnquiries: "Pending Enquiries",
        activeOrders: "Active Orders",
        monthlySales: "Recorded Sales",
        totalOrdersCompleted: "Completed Orders",
      },
      salesOverview: "Sales Overview",
      salesSubtitle: "Calculated from your confirmed and completed orders",
      quickActions: "Quick Actions",
      qaCatalog: "Smart AI Cataloguer",
      qaCatalogSub: "Photo + voice listing in EN & HI",
      qaStudio: "AI Image Studio",
      qaStudioSub: "Clean backdrop & edit photos",
      qaPricing: "Pricing Assistant",
      qaPricingSub: "Fair cost & bulk price guide",
      qaEnquiries: "Buyer Enquiries",
      qaEnquiriesSub: "Respond & convert to orders",
      recentProducts: "Recent Products",
      viewAll: "View all",
      recentEnquiries: "Recent Buyer Enquiries",
      aiTipsTitle: "AI Business Recommendations",
      aiTipsSub: "Actionable guidance based on your own catalog and enquiries",
      alertsTitle: "Alerts & Updates",
      alertsEmpty: "You are all caught up.",
      noRecentProducts: "No products yet. Add your first craft using voice and photo.",
      noRecentEnquiries: "No buyer enquiries yet. Publish products to start receiving B2B requests.",
      tipUnpublished: "You have {count} draft product(s) ready to publish to B2B buyers.",
      tipPendingEnquiry: "{count} new buyer enquiry(ies) are waiting for your reply.",
      tipLowStock: "{count} product(s) have low stock (under 5 units). Update inventory to keep orders flowing.",
      tipStudioUpgrade: "Enhance product photos in AI Image Studio to give listings a clean storefront look.",
    },
    products: {
      title: "My Products & Inventory",
      subtitle: "Manage your own craft listings, inventory quantities, wholesale pricing, and publication status.",
      searchPlaceholder: "Search by name, material, or category...",
      allCategories: "All Categories",
      allStatuses: "All Statuses",
      publishedOnly: "Published",
      draftOnly: "Drafts",
      outOfStockOnly: "Out of Stock",
      gridView: "Grid view",
      listView: "List view",
      sellingPrice: "Selling Price",
      wholesalePrice: "Wholesale Price",
      material: "Material",
      stock: "Available Qty",
      moq: "Min Order (MOQ)",
      publish: "Publish",
      unpublish: "Unpublish",
      duplicate: "Duplicate",
      exportSchema: "Export",
      editProduct: "Edit",
      emptyTitle: "No matching products",
      emptyDesc: "Try clearing filters or add a new handcrafted product using AI Studio and voice.",
      removedToast: "Removed from catalog.",
      updatedToast: "Product updated.",
      deletedToast: "Product deleted.",
      editModalTitle: "Edit Product Details",
      titleEn: "Product Name (English)",
      titleHi: "Product Name (Hindi)",
      descEn: "Description (English)",
      descHi: "Description (Hindi)",
      materialsCsv: "Materials (comma separated)",
      dimensions: "Dimensions",
      productionDays: "Lead Time (Days)",
      updateStock: "Available Quantity",
      saveChanges: "Save Changes",
      exportModalTitle: "B2B Export Preview (Simulated)",
      detailsModalTitle: "Product Details",
      hsnLabel: "HSN Code",
      gemLabel: "Marketplace Category",
      originalVsEnhanced: "Listing Photos",
      originalLabel: "Original",
      enhancedLabel: "Studio Image",
      validationTitleRequired: "Please enter a product name.",
      validationPricePositive: "Selling price must be greater than zero.",
      inStockBadge: "In Stock",
      lowStockBadge: "Low Stock",
    },
    studio: {
      eyebrow: "AI Product Photography",
      title: "AI Image Studio",
      subtitle: "Capture or upload real craft photos. Clean backgrounds, tune lighting, and compare before & after without changing your original design.",
      uploadBtn: "Upload Photos",
      uploadMultipleHint: "Select one or multiple photos from your device",
      cameraBtn: "Use Camera",
      captureBtn: "Capture Photo",
      cancelCamera: "Cancel",
      cameraError: "Camera access is unavailable on this device. Please upload a photo instead.",
      galleryLabel: "Uploaded Photos",
      catalogPicker: "From My Products",
      beforeLabel: "BEFORE",
      afterLabel: "AFTER",
      viewSideBySide: "Side by Side",
      viewSlider: "Compare Slider",
      editImageBtn: "Edit Image",
      closeEditorBtn: "Done Editing",
      enhanceBtn: "Enhance Image",
      regenerateBtn: "Regenerate Enhancement",
      aiCheckBtn: "AI Quality Check",
      resetBtn: "Reset Edits",
      undoBtn: "Undo",
      applyChangesBtn: "Apply Changes",
      saveEnhancedBtn: "Save to Product",
      downloadBtn: "Download",
      useForListingBtn: "Use Image for Listing",
      useForNewListingBtn: "Create New Listing",
      selectTargetProduct: "Select product to update",
      attachSuccess: "Enhanced photo saved separately! Original photo is preserved.",
      bgTitle: "Studio Background",
      bgWhite: "Clean White",
      bgLinen: "Warm Linen",
      bgStone: "Soft Stone",
      bgIce: "Sky Ice",
      bgNone: "Keep Original",
      bgCleanupToggle: "Remove & replace background",
      bgPreserveNote: "Your original craft shape, colors, weave, embroidery, and patterns are strictly preserved.",
      cropRatio: "Crop Ratio",
      cropZoom: "Crop / Zoom",
      rotateLabel: "Rotate",
      rotateLeft: "Rotate Left",
      rotateRight: "Rotate Right",
      brightness: "Brightness",
      contrast: "Contrast",
      saturation: "Color Vibrance",
      sharpness: "Clarity / Sharpness",
      processing: "Enhancing...",
      apiNoticeTitle: "Enhancement Engine Status",
      apiConfiguredNote: "Gemini Vision AI is configured on the server for photo quality coaching. Background cleanup, lighting, crop, and rotation run deterministically on-device to preserve exact product geometry and textures.",
      apiUnavailableNote: "External AI background-removal API (GEMINI_API_KEY / rembg) is not configured on the server. On-device canvas cleanup & lighting edits are active — this is NOT a generative replacement image. Your original photograph is never overwritten.",
      aiFeedbackTitle: "AI Photo Quality Feedback",
      noImageYet: "Upload or capture a product photo to start.",
      export1080: "Export 1080px",
      export600: "Export 600px",
      presetsTitle: "One-Tap Studio Looks",
      presetCleanWhite: "Clean White",
      presetWarmLinen: "Warm Linen",
      presetSoftStone: "Soft Stone",
      presetSkyStudio: "Sky Studio",
      historyLabel: "Original photo stays untouched",
      unsavedChanges: "You have unsaved edits",
      editsApplied: "Edits applied to studio preview.",
      uploadValidation: "Please select valid image files (JPG, PNG, or WebP).",
    },
    pricing: {
      eyebrow: "Transparent Cost Intelligence",
      title: "AI Pricing Assistant",
      subtitle: "Enter your real production costs to calculate a fair selling price, wholesale rate, profit margin, and bulk tiers.",
      selectProduct: "Load from My Products",
      manualEntryOption: "— Calculate for a new item —",
      rawMaterialCost: "Raw Material Cost (₹)",
      laborCost: "Labour Cost (₹ / hr)",
      laborHours: "Manufacturing Time (hrs)",
      hourlyRate: "Labour Rate / Hour (₹)",
      manufacturingExpenses: "Manufacturing Expenses (₹)",
      packagingCost: "Packaging Cost (₹)",
      transportCost: "Transportation Cost (₹)",
      desiredProfitMargin: "Desired Profit Margin (%)",
      minOrderQty: "Minimum Order Qty (units)",
      totalProductionCost: "Total Production Cost",
      calculateBtn: "Calculate Fair Price",
      calculating: "Calculating...",
      suggestedSellingPrice: "Suggested Selling Price",
      estimatedProfit: "Estimated Profit / Unit",
      profitMargin: "Effective Profit Margin",
      wholesalePrice: "Wholesale Price",
      fairRange: "Typical Fair Range",
      costBreakdownTitle: "Cost & Profit Breakdown",
      materialShort: "Material",
      laborShort: "Labour",
      mfgShort: "Mfg Exp.",
      packShipShort: "Pack + Ship",
      profitShort: "Est. Profit",
      bulkTitle: "Bulk Discount Suggestions",
      bulkDiscountOff: "off",
      explanationTitle: "How this was calculated",
      comparablesTitle: "Similar Market Reference Items",
      noComparables: "No reference items available.",
      finalPriceLabel: "Final Selling Price (₹)",
      finalWholesaleLabel: "Final Wholesale Price (₹)",
      savePriceBtn: "Save Pricing to Product",
      savedPriceMsg: "Pricing saved to product.",
      readyTitle: "Transparent Pricing Calculator",
      readyDesc: "Fill in your actual material, labour, manufacturing, packaging, and transport costs. You always stay in control of the final price.",
      validationPositive: "Costs must be zero or positive numbers.",
    },
    enquiries: {
      title: "B2B Buyer Enquiries",
      subtitle: "Review incoming wholesale requests, reply with quotations, accept or reject, and convert accepted requests into orders.",
      tabAll: "All Enquiries",
      tabNew: "New",
      tabCountered: "Quoted",
      tabAccepted: "Accepted",
      tabDeclined: "Rejected",
      buyerLabel: "Buyer / Business",
      requestedQty: "Requested Qty",
      requestedPrice: "Requested Price",
      enquiryDate: "Enquiry Date",
      totalValue: "Estimated Total",
      acceptBtn: "Accept Request",
      convertToOrderBtn: "Convert to Order",
      sendQuoteBtn: "Send Quotation",
      rejectBtn: "Reject",
      viewHistory: "Negotiation Log",
      emptyTitle: "No buyer enquiries in this view",
      emptyDesc: "Keep your products published with clear pricing and MOQ to receive B2B enquiries.",
      quoteModalTitle: "Send Quotation to Buyer",
      quotePriceLabel: "Quoted Price per Unit (₹)",
      timelineLabel: "Production Timeline (Days)",
      noteLabel: "Message to Buyer",
      notePlaceholder: "Mention packaging, lead time, or bulk discount terms...",
      sendOfferBtn: "Send Quotation",
      acceptedToast: "Enquiry accepted and converted into a confirmed order.",
      rejectedToast: "Enquiry marked as rejected.",
      counterSentToast: "Quotation sent to buyer.",
      defaultAcceptMsg: "Quotation accepted. Preparing production schedule.",
      defaultDeclineMsg: "Unable to fulfill this request at the moment.",
      yourResponse: "Your response",
    },
    orders: {
      title: "Order Management",
      subtitle: "Track confirmed orders separately from enquiries — move them through pending, processing, dispatched, and completed stages.",
      tabAll: "All Orders",
      tabPending: "Pending",
      tabProcessing: "Processing",
      tabDispatched: "Dispatched",
      tabCompleted: "Completed",
      orderNumber: "Order ID",
      buyer: "Buyer Business",
      deliveryLocation: "Delivery Location",
      orderTotal: "Order Value",
      markProcessing: "Start Processing",
      markDispatched: "Mark Dispatched",
      markCompleted: "Mark Completed",
      emptyTitle: "No orders in this stage",
      emptyDesc: "Accepted buyer enquiries automatically appear here as confirmed orders.",
      updatedToast: "Order status updated.",
    },
    messages: {
      title: "Buyer Messages",
      subtitle: "Direct conversation threads with buyers. Translate incoming messages into your chosen language.",
      placeholder: "Write a reply in your language...",
      sendBtn: "Send",
      translateBtn: "Translate",
      translating: "Translating...",
      emptyText: "No messages yet. Buyer messages linked to your business will appear here.",
      youLabel: "You",
      buyerLabel: "Buyer",
      translateUnavailable: "Live translation requires GEMINI_API_KEY configured on the server.",
    },
    analytics: {
      title: "Business Analytics",
      subtitle: "Snapshot of your own catalog views, enquiries, and confirmed orders.",
      productViews: "Product Views",
      totalEnquiries: "Total Enquiries",
      confirmedOrders: "Confirmed Orders",
      avgOrderValue: "Avg. Order Value",
      trendTitle: "Recorded Order Value by Month",
      noRevenueData: "Confirm orders to populate your monthly revenue chart.",
      categoryBreakdown: "Your Products by Category",
    },
    profile: {
      title: "Business Profile",
      subtitle: "Manage only your own business information shown to B2B buyers.",
      businessName: "Business / Workshop Name",
      artisanName: "Artisan Full Name",
      locationLabel: "Cluster / City",
      stateLabel: "State",
      craftSpecialisation: "Craft Specialisation",
      businessDesc: "Business Description / Craft Story",
      yearsExperience: "Years of Experience",
      productsManufactured: "Products Manufactured",
      productionCapacity: "Monthly Production Capacity",
      contactPhone: "Contact Number",
      certifications: "Certifications (if any)",
      certificationsPlaceholder: "e.g., GI Tag Registered, Handloom Mark (leave blank if none)",
      avatarUpload: "Update Business Photo",
      saveBtn: "Save Business Profile",
      savedToast: "Business profile updated.",
      validationNameRequired: "Artisan name cannot be empty.",
      privacyNote: "Only your authenticated business profile is visible here. Other artisans' details are never exposed.",
    },
    wizard: {
      title: "AI Smart Product Cataloguer",
      steps: {
        photo: "1. Photo Studio",
        voice: "2. Voice & Details",
        price: "3. Fair Pricing",
        publish: "4. Review & Save",
      },
      openCamera: "Open Camera",
      capturePhoto: "Capture Photo",
      uploadPhoto: "Upload Photo",
      useSample: "Or try a sample craft",
      before: "BEFORE",
      after: "AFTER",
      backdropWhite: "Clean White",
      backdropStone: "Soft Stone",
      backdropLinen: "Warm Linen",
      backdropIce: "Sky Ice",
      styleTitle: "Photo Style",
      styleStudio: "Clean studio photo",
      styleStudioSub: "Plain backdrop for catalogs & GeM",
      styleLifestyle: "Lifestyle scene",
      styleLifestyleSub: "Real-world setting with light props",
      styleAuto: "Let AI choose",
      styleAutoSub: "Best studio + scene match",
      enhanceBtnLabel: "Enhance Image with AI",
      progressUnderstanding: "Understanding your product",
      progressSettingUp: "Setting up the studio",
      progressTaking: "Taking the photo",
      progressChecking: "Checking it matches your product",
      badgeAiStudio: "AI studio photo",
      badgeAiScene: "AI scene photo",
      badgeAiCutout: "AI studio cutout",
      badgeBasic: "Basic enhancement",
      checkSimilarity: "Check similarity",
      aiSceneSellerWarning: "Make sure the product really looks like this.",
      lifestyleCaption: "AI-generated scene, product shown as photographed",
      lifestyleThumbLabel: "Lifestyle Scene",
      primaryThumbLabel: "Studio Photo",
      addToGallery: "Add to gallery",
      addedToGallery: "Added to gallery",
      tryAgain: "Try again",
      useOriginal: "Use original photo",
      categoryMismatchPrompt: "This looks like {{category}}. Switch category?",
      switchBtn: "Switch",
      warnLowConfidence: "We could not clearly spot the product. Place it in the center with good light and retake the photo.",
      warnLifestyleRejected: "The lifestyle scene changed the product, so we kept only the clean studio photo.",
      warnAiRejectedCutout: "AI changed the look of the product, so we kept the clean studio cutout instead.",
      rateLimitCountdown: "Too many AI requests right now. Please try again in {{seconds}}s.",
      galleryNoteStep4: "Studio photo is kept as the main listing & GeM image.",
      analyzePhoto: "AI Quality Check",
      export1080: "Export 1080px",
      next: "Next Step",
      back: "Back",
      close: "Close",
      voiceHeading: "Speak or type about your product",
      voiceLanguageHint: "Input language",
      recordStart: "Tap to Speak",
      recordStop: "Stop Recording",
      recordingNow: "Listening... speak clearly",
      transcribing: "Converting speech to text...",
      speechLiveHint: "Using live speech recognition. Speak naturally in your language.",
      speechFallbackHint: "Using server audio transcription when GEMINI_API_KEY is configured.",
      sampleVoice: "Fill Sample Description",
      transcriptLabel: "Recognized / Typed Product Details",
      transcriptPlaceholder: "Describe material, handmade technique, size, color, and hours spent...",
      generateListing: "Generate English & Hindi Listing",
      generating: "Generating...",
      honestyNote: "Only facts you provide are extracted. Unstated materials, certifications, or dimensions are never invented.",
      titleEnLabel: "Product Title (English)",
      titleHiLabel: "Product Title (Hindi)",
      descEnLabel: "Description (English)",
      descHiLabel: "Description (Hindi)",
      materialsLabel: "Materials",
      tagsLabel: "Search Tags",
      dimensionsLabel: "Dimensions (if stated)",
      techniqueLabel: "Technique / Manufacturing",
      hsnLabel: "HSN Code",
      gemLabel: "Category Mapping",
      rawMaterialCost: "Raw Material Cost (₹)",
      laborHours: "Manufacturing Time (hrs)",
      hourlyRate: "Labour Rate / hr (₹)",
      manufacturingExpenses: "Manufacturing Expenses (₹)",
      packagingCost: "Packaging Cost (₹)",
      transportCost: "Transport Cost (₹)",
      calculatePrice: "Calculate Fair Price",
      suggestedPrice: "Suggested Selling Price",
      wholesaleSuggested: "Suggested Wholesale Price",
      fairRange: "Fair Range",
      acceptSuggested: "Use Suggested Prices",
      yourFinalPrice: "Final Selling Price (₹)",
      yourWholesalePrice: "Wholesale Price (₹)",
      stockQty: "Available Stock",
      moqQty: "Minimum Order Qty (MOQ)",
      productionDays: "Lead Time (Days)",
      publishNow: "Publish Listing",
      saveDraft: "Save as Draft",
      publishSuccess: "Product saved to your catalog!",
      guidanceHoldSteady: "Hold steady",
      guidanceMoreLight: "Move closer to light",
      guidanceCenter: "Center the product",
      guidanceReady: "Good lighting",
      sampleTranscript: "Handwoven indigo cotton and silk stole with zari border, made in Varanasi using pit loom, size 2m by 0.7m, takes 18 hours.",
      micBlocked: "Microphone access was blocked. Please type or use the sample description.",
      cameraBlocked: "Camera unavailable. Please upload a photo from your device.",
      noInventedWarning: "Review every generated field carefully before saving.",
      liveSpeechActive: "Live Speech-to-Text active",
      editBeforeSave: "You can edit any field below before continuing.",
    },
  },
  hi: {
    brandTag: "कारीगर स्टूडियो",
    languageLabel: "भाषा",
    switchToBuyer: "खरीदार बाज़ार",
    partnerAdmin: "एडमिन पैनल",
    backToHome: "होम पर जाएं",
    nav: {
      dashboard: "डैशबोर्ड",
      products: "मेरे उत्पाद",
      studio: "AI फोटो स्टूडियो",
      pricing: "कीमत सहायक",
      enquiries: "खरीदार पूछताछ",
      orders: "ऑर्डर",
      messages: "संदेश",
      analytics: "विश्लेषण",
      profile: "व्यापार प्रोफ़ाइल",
    },
    categories: {
      textile: "कपड़ा और हैंडलूम",
      pottery: "मिट्टी और पॉटरी",
      metalwork: "पीतल और धातु",
      wood: "लकड़ी नक्काशी",
      jewelry: "हस्तनिर्मित गहने",
    },
    status: {
      new: "नई पूछताछ",
      countered: "कोटेशन भेजा गया",
      accepted: "स्वीकृत",
      declined: "अस्वीकृत",
      confirmed: "लंबित",
      in_production: "प्रक्रिया में",
      shipped: "भेज दिया गया",
      completed: "पूर्ण",
      published: "प्रकाशित",
      draft: "ड्राफ्ट",
      out_of_stock: "स्टॉक खत्म",
      queued_offline: "लोकल सेव",
      verified: "सत्यापित",
      pending: "समीक्षाधीन",
      standard: "सामान्य",
    },
    common: {
      addNewProduct: "नया उत्पाद जोड़ें",
      cancel: "रद्द करें",
      close: "बंद करें",
      save: "सेव करें",
      saved: "सेव हो गया",
      edit: "बदलें",
      delete: "हटाएं",
      apply: "लागू करें",
      reset: "रीसेट करें",
      undo: "वापस लें",
      search: "खोजें",
      all: "सभी",
      loading: "लोड हो रहा है...",
      units: "पीस",
      perUnit: "/ पीस",
      days: "दिन",
      hours: "घंटे",
      noData: "कोई डेटा उपलब्ध नहीं",
      listen: "सुनें",
      stop: "रोकें",
      viewDetails: "विवरण देखें",
      dismiss: "हटाएं",
      confirmDelete: "क्या आप इस उत्पाद को हटाना चाहते हैं?",
      errorGeneric: "कुछ गलत हो गया। कृपया दोबारा प्रयास करें।",
      successGeneric: "सफलतापूर्वक अपडेट हुआ।",
      illustrativeTag: "संदर्भ डेटा",
      aiActive: "AI सक्रिय",
      aiNotConfigured: "AI कुंजी नहीं मिली",
    },
    dashboard: {
      greeting: "नमस्ते",
      welcomeSub: "कैटलॉग, सही कीमत और थोक खरीदारों से जुड़ने का आपका निजी डिजिटल व्यापार प्रबंधक।",
      welcomeVoice: "आपके कारीगर स्टूडियो में स्वागत है। फोटो अपलोड करें, अपनी भाषा में बोलें और सीधे थोक खरीदारों से जुड़ें।",
      kpis: {
        totalProducts: "कुल उत्पाद",
        publishedProducts: "प्रकाशित उत्पाद",
        pendingEnquiries: "लंबित पूछताछ",
        activeOrders: "सक्रिय ऑर्डर",
        monthlySales: "दर्ज बिक्री",
        totalOrdersCompleted: "पूरे ऑर्डर",
      },
      salesOverview: "बिक्री सारांश",
      salesSubtitle: "आपके पक्के और पूरे हुए ऑर्डरों पर आधारित",
      quickActions: "त्वरित कार्य",
      qaCatalog: "स्मार्ट AI कैटलॉगर",
      qaCatalogSub: "फोटो और आवाज से हिंदी व अंग्रेजी लिस्टिंग",
      qaStudio: "AI फोटो स्टूडियो",
      qaStudioSub: "बैकग्राउंड साफ करें और फोटो सुधारें",
      qaPricing: "कीमत सहायक",
      qaPricingSub: "लागत और थोक भाव की सही गणना",
      qaEnquiries: "खरीदार पूछताछ",
      qaEnquiriesSub: "जवाब दें और ऑर्डर में बदलें",
      recentProducts: "हाल के उत्पाद",
      viewAll: "सभी देखें",
      recentEnquiries: "हाल की खरीदार पूछताछ",
      aiTipsTitle: "AI व्यापार सुझाव",
      aiTipsSub: "आपके अपने उत्पादों और पूछताछ के आधार पर सुझाव",
      alertsTitle: "अलर्ट और अपडेट",
      alertsEmpty: "सभी सूचनाएं पढ़ी जा चुकी हैं।",
      noRecentProducts: "अभी कोई उत्पाद नहीं है। फोटो और आवाज से अपना पहला उत्पाद जोड़ें।",
      noRecentEnquiries: "अभी कोई पूछताछ नहीं है। ऑर्डर पाने के लिए उत्पाद प्रकाशित करें।",
      tipUnpublished: "आपके {count} उत्पाद ड्राफ्ट में हैं — उन्हें प्रकाशित करके खरीदारों तक पहुँचाएँ।",
      tipPendingEnquiry: "{count} नई खरीदार पूछताछ आपके जवाब का इंतज़ार कर रही हैं।",
      tipLowStock: "{count} उत्पादों का स्टॉक कम है (5 से कम)। कृपया स्टॉक अपडेट करें।",
      tipStudioUpgrade: "अपनी फोटो को साफ और पेशेवर बनाने के लिए AI फोटो स्टूडियो का उपयोग करें।",
    },
    products: {
      title: "मेरे उत्पाद और स्टॉक",
      subtitle: "अपने उत्पाद, स्टॉक, थोक मूल्य और प्रकाशन स्थिति प्रबंधित करें।",
      searchPlaceholder: "नाम, सामग्री या श्रेणी से खोजें...",
      allCategories: "सभी श्रेणियाँ",
      allStatuses: "सभी स्थितियाँ",
      publishedOnly: "प्रकाशित",
      draftOnly: "ड्राफ्ट",
      outOfStockOnly: "स्टॉक खत्म",
      gridView: "ग्रिड दृश्य",
      listView: "सूची दृश्य",
      sellingPrice: "बिक्री कीमत",
      wholesalePrice: "थोक कीमत",
      material: "सामग्री",
      stock: "उपलब्ध स्टॉक",
      moq: "न्यूनतम ऑर्डर (MOQ)",
      publish: "प्रकाशित करें",
      unpublish: "अप्रकाशित करें",
      duplicate: "कॉपी बनाएं",
      exportSchema: "एक्सपोर्ट",
      editProduct: "संपादित करें",
      emptyTitle: "कोई उत्पाद नहीं मिला",
      emptyDesc: "फ़िल्टर साफ़ करें या AI स्टूडियो व आवाज से नया उत्पाद जोड़ें।",
      removedToast: "कैटलॉग से हटाया गया।",
      updatedToast: "उत्पाद अपडेट हो गया।",
      deletedToast: "उत्पाद हटा दिया गया।",
      editModalTitle: "उत्पाद विवरण बदलें",
      titleEn: "उत्पाद नाम (English)",
      titleHi: "उत्पाद नाम (हिन्दी)",
      descEn: "विवरण (English)",
      descHi: "विवरण (हिन्दी)",
      materialsCsv: "सामग्री (कॉमा लगाकर)",
      dimensions: "आकार / माप",
      productionDays: "बनाने का समय (दिन)",
      updateStock: "उपलब्ध संख्या",
      saveChanges: "बदलाव सेव करें",
      exportModalTitle: "B2B एक्सपोर्ट पूर्वावलोकन (सिम्युलेटेड)",
      detailsModalTitle: "उत्पाद विवरण",
      hsnLabel: "HSN कोड",
      gemLabel: "बाज़ार श्रेणी",
      originalVsEnhanced: "लिस्टिंग फोटो",
      originalLabel: "मूल फोटो",
      enhancedLabel: "स्टूडियो फोटो",
      validationTitleRequired: "कृपया उत्पाद का नाम लिखें।",
      validationPricePositive: "बिक्री कीमत शून्य से अधिक होनी चाहिए।",
      inStockBadge: "उपलब्ध",
      lowStockBadge: "कम स्टॉक",
    },
    studio: {
      eyebrow: "AI उत्पाद फोटोग्राफी",
      title: "AI फोटो स्टूडियो",
      subtitle: "असली फोटो खींचें या अपलोड करें। डिज़ाइन बदले बिना बैकग्राउंड साफ करें, रोशनी ठीक करें और पहले व बाद की तुलना करें।",
      uploadBtn: "फोटो अपलोड करें",
      uploadMultipleHint: "फोन या कंप्यूटर से एक या अधिक फोटो चुनें",
      cameraBtn: "कैमरा खोलें",
      captureBtn: "फोटो खींचें",
      cancelCamera: "रद्द करें",
      cameraError: "इस डिवाइस पर कैमरा उपलब्ध नहीं है। कृपया फोटो अपलोड करें।",
      galleryLabel: "अपलोड की गई फोटो",
      catalogPicker: "मेरे उत्पादों से चुनें",
      beforeLabel: "पहले (BEFORE)",
      afterLabel: "बाद में (AFTER)",
      viewSideBySide: "आमने-सामने",
      viewSlider: "स्लाइडर तुलना",
      editImageBtn: "फोटो एडिट करें",
      closeEditorBtn: "एडिटिंग पूर्ण",
      enhanceBtn: "फोटो सुधारें",
      regenerateBtn: "दोबारा सुधारें",
      aiCheckBtn: "AI गुणवत्ता जांच",
      resetBtn: "बदलाव रीसेट करें",
      undoBtn: "पिछला",
      applyChangesBtn: "बदलाव लागू करें",
      saveEnhancedBtn: "उत्पाद में सेव करें",
      downloadBtn: "डाउनलोड करें",
      useForListingBtn: "लिस्टिंग में लगाएं",
      useForNewListingBtn: "नई लिस्टिंग बनाएं",
      selectTargetProduct: "अपडेट करने के लिए उत्पाद चुनें",
      attachSuccess: "सुधरी हुई फोटो अलग से सेव हो गई! मूल फोटो सुरक्षित है।",
      bgTitle: "स्टूडियो बैकग्राउंड",
      bgWhite: "साफ सफेद",
      bgLinen: "हल्का लिनन",
      bgStone: "सॉफ्ट स्टोन",
      bgIce: "स्काई आइस",
      bgNone: "मूल रखें",
      bgCleanupToggle: "बैकग्राउंड हटाएं व बदलें",
      bgPreserveNote: "आपके उत्पाद का असली आकार, रंग, बुनाई, कढ़ाई और पैटर्न बिल्कुल सुरक्षित रहते हैं।",
      cropRatio: "क्रॉप अनुपात",
      cropZoom: "ज़ूम / क्रॉप",
      rotateLabel: "घुमाएं",
      rotateLeft: "बाएं घुमाएं",
      rotateRight: "दाएं घुमाएं",
      brightness: "चमक (Brightness)",
      contrast: "कंट्रास्ट (Contrast)",
      saturation: "रंग संतुलन",
      sharpness: "स्पष्टता (Clarity)",
      processing: "सुधार हो रहा है...",
      apiNoticeTitle: "इमेज एन्हांसमेंट इंजन स्थिति",
      apiConfiguredNote: "फोटो जांच के लिए सर्वर पर Gemini Vision AI सक्रिय है। मूल उत्पाद का डिज़ाइन सुरक्षित रखने के लिए बैकग्राउंड सफाई, रोशनी, क्रॉप और रोटेशन डिवाइस पर सटीक रूप से होते हैं।",
      apiUnavailableNote: "बाहरी AI बैकग्राउंड रिमूवल API (GEMINI_API_KEY) सर्वर पर कॉन्फ़िगर नहीं है। अभी ऑन-डिवाइस कैनवास एन्हांसमेंट काम कर रहा है — यह कोई नकली AI उत्पाद नहीं बनाता। आपकी मूल फोटो सुरक्षित रहती है।",
      aiFeedbackTitle: "AI फोटो गुणवत्ता सलाह",
      noImageYet: "शुरू करने के लिए फोटो अपलोड करें या खींचें।",
      export1080: "1080px डाउनलोड",
      export600: "600px डाउनलोड",
      presetsTitle: "त्वरित स्टूडियो लुक",
      presetCleanWhite: "साफ सफेद",
      presetWarmLinen: "वॉर्म लिनन",
      presetSoftStone: "सॉफ्ट स्टोन",
      presetSkyStudio: "स्काई स्टूडियो",
      historyLabel: "मूल फोटो कभी नहीं मिटती",
      unsavedChanges: "असुरक्षित बदलाव मौजूद हैं",
      editsApplied: "बदलाव स्टूडियो प्रीव्यू पर लागू हो गए।",
      uploadValidation: "कृपया सही इमेज फ़ाइल (JPG, PNG, WebP) चुनें।",
    },
    pricing: {
      eyebrow: "पारदर्शी लागत गणना",
      title: "AI कीमत सहायक",
      subtitle: "कच्चे माल, मेहनत, पैकिंग और परिवहन खर्च डालकर उचित बिक्री कीमत, थोक भाव और मुनाफा निकालें।",
      selectProduct: "मेरे उत्पाद से लोड करें",
      manualEntryOption: "— नए उत्पाद की गणना करें —",
      rawMaterialCost: "कच्चे माल का खर्च (₹)",
      laborCost: "मज़दूरी दर (₹ / घंटा)",
      laborHours: "बनाने का समय (घंटे)",
      hourlyRate: "प्रति घंटा मज़दूरी (₹)",
      manufacturingExpenses: "निर्माण / अन्य खर्च (₹)",
      packagingCost: "पैकिंग खर्च (₹)",
      transportCost: "परिवहन खर्च (₹)",
      desiredProfitMargin: "वांछित मुनाफा (%)",
      minOrderQty: "न्यूनतम ऑर्डर मात्रा (MOQ)",
      totalProductionCost: "कुल उत्पादन लागत",
      calculateBtn: "उचित कीमत निकालें",
      calculating: "गणना हो रही है...",
      suggestedSellingPrice: "सुझाई गई बिक्री कीमत",
      estimatedProfit: "अनुमानित मुनाफा / पीस",
      profitMargin: "वास्तविक मुनाफा मार्जिन",
      wholesalePrice: "थोक कीमत",
      fairRange: "उचित मूल्य सीमा",
      costBreakdownTitle: "लागत और मुनाफा विवरण",
      materialShort: "माल",
      laborShort: "मज़दूरी",
      mfgShort: "निर्माण",
      packShipShort: "पैकिंग/परिवहन",
      profitShort: "मुनाफा",
      bulkTitle: "थोक छूट सुझाव",
      bulkDiscountOff: "छूट",
      explanationTitle: "यह कीमत कैसे निकाली गई",
      comparablesTitle: "समान संदर्भ उत्पाद",
      noComparables: "कोई संदर्भ उत्पाद उपलब्ध नहीं।",
      finalPriceLabel: "अंतिम बिक्री कीमत (₹)",
      finalWholesaleLabel: "अंतिम थोक कीमत (₹)",
      savePriceBtn: "कीमत उत्पाद में सेव करें",
      savedPriceMsg: "कीमत सेव हो गई।",
      readyTitle: "पारदर्शी कीमत कैलकुलेटर",
      readyDesc: "अपनी असली लागत भरें। अंतिम कीमत तय करने का अधिकार हमेशा आपका रहता है।",
      validationPositive: "खर्च शून्य या उससे अधिक होना चाहिए।",
    },
    enquiries: {
      title: "B2B खरीदार पूछताछ",
      subtitle: "खरीदारों के अनुरोध देखें, कोटेशन भेजें, स्वीकार या अस्वीकार करें और ऑर्डर में बदलें।",
      tabAll: "सभी",
      tabNew: "नई",
      tabCountered: "कोटेशन भेजा",
      tabAccepted: "स्वीकृत",
      tabDeclined: "अस्वीकृत",
      buyerLabel: "खरीदार / कंपनी",
      requestedQty: "मांगी गई मात्रा",
      requestedPrice: "मांगी गई कीमत",
      enquiryDate: "तारीख",
      totalValue: "अनुमानित कुल मूल्य",
      acceptBtn: "स्वीकार करें",
      convertToOrderBtn: "ऑर्डर बनाएं",
      sendQuoteBtn: "कोटेशन भेजें",
      rejectBtn: "अस्वीकार करें",
      viewHistory: "बातचीत विवरण",
      emptyTitle: "इस सूची में कोई पूछताछ नहीं",
      emptyDesc: "उत्पादों को सही कीमत और MOQ के साथ प्रकाशित रखें।",
      quoteModalTitle: "खरीदार को कोटेशन भेजें",
      quotePriceLabel: "प्रति पीस कीमत (₹)",
      timelineLabel: "तैयार करने का समय (दिन)",
      noteLabel: "खरीदार के लिए संदेश",
      notePlaceholder: "पैकिंग, डिलीवरी समय या थोक छूट के बारे में लिखें...",
      sendOfferBtn: "कोटेशन भेजें",
      acceptedToast: "पूछताछ स्वीकार हो गई और ऑर्डर बन गया।",
      rejectedToast: "पूछताछ अस्वीकार कर दी गई।",
      counterSentToast: "कोटेशन भेज दिया गया।",
      defaultAcceptMsg: "कोटेशन स्वीकार किया गया। उत्पादन तैयारी शुरू।",
      defaultDeclineMsg: "अभी यह अनुरोध पूरा करना संभव नहीं है।",
      yourResponse: "आपका जवाब",
    },
    orders: {
      title: "ऑर्डर प्रबंधन",
      subtitle: "स्वीकृत ऑर्डरों को लंबित, प्रक्रिया में, भेजा गया और पूर्ण चरणों में अलग से प्रबंधित करें।",
      tabAll: "सभी ऑर्डर",
      tabPending: "लंबित",
      tabProcessing: "प्रक्रिया में",
      tabDispatched: "भेज दिया गया",
      tabCompleted: "पूर्ण",
      orderNumber: "ऑर्डर नंबर",
      buyer: "खरीदार कंपनी",
      deliveryLocation: "डिलीवरी स्थान",
      orderTotal: "कुल राशि",
      markProcessing: "प्रक्रिया शुरू करें",
      markDispatched: "भेजा गया चिह्नित करें",
      markCompleted: "पूर्ण चिह्नित करें",
      emptyTitle: "इस चरण में कोई ऑर्डर नहीं",
      emptyDesc: "स्वीकृत पूछताछ अपने-आप यहाँ ऑर्डर के रूप में दिखती हैं।",
      updatedToast: "ऑर्डर स्थिति अपडेट हो गई।",
    },
    messages: {
      title: "खरीदार संदेश",
      subtitle: "खरीदारों से सीधी बातचीत करें और संदेशों का अपनी भाषा में अनुवाद करें।",
      placeholder: "अपनी भाषा में जवाब लिखें...",
      sendBtn: "भेजें",
      translateBtn: "अनुवाद करें",
      translating: "अनुवाद हो रहा है...",
      emptyText: "अभी कोई संदेश नहीं है।",
      youLabel: "आप",
      buyerLabel: "खरीदार",
      translateUnavailable: "लाइव अनुवाद के लिए सर्वर पर GEMINI_API_KEY आवश्यक है।",
    },
    analytics: {
      title: "व्यापार विश्लेषण",
      subtitle: "आपके उत्पादों, पूछताछ और पक्के ऑर्डरों की जानकारी।",
      productViews: "उत्पाद देखे गए",
      totalEnquiries: "कुल पूछताछ",
      confirmedOrders: "पक्के ऑर्डर",
      avgOrderValue: "औसत ऑर्डर मूल्य",
      trendTitle: "मासिक दर्ज ऑर्डर मूल्य",
      noRevenueData: "मासिक चार्ट देखने के लिए ऑर्डर स्वीकार करें।",
      categoryBreakdown: "श्रेणी अनुसार आपके उत्पाद",
    },
    profile: {
      title: "व्यापार प्रोफ़ाइल",
      subtitle: "सिर्फ अपनी व्यापारिक जानकारी संपादित करें।",
      businessName: "व्यापार / वर्कशॉप का नाम",
      artisanName: "कारीगर का पूरा नाम",
      locationLabel: "क्लस्टर / शहर",
      stateLabel: "राज्य",
      craftSpecialisation: "शिल्प विशेषज्ञता",
      businessDesc: "व्यापार का विवरण",
      yearsExperience: "अनुभव (वर्षों में)",
      productsManufactured: "बनाए जाने वाले उत्पाद",
      productionCapacity: "मासिक उत्पादन क्षमता",
      contactPhone: "संपर्क नंबर",
      certifications: "प्रमाण पत्र (यदि कोई हो)",
      certificationsPlaceholder: "जैसे: GI टैग, हैंडलूम मार्क (यदि नहीं हो तो खाली छोड़ें)",
      avatarUpload: "व्यापार फोटो बदलें",
      saveBtn: "प्रोफ़ाइल सेव करें",
      savedToast: "प्रोफ़ाइल अपडेट हो गई।",
      validationNameRequired: "कारीगर का नाम आवश्यक है।",
      privacyNote: "यहाँ केवल आपकी अपनी प्रमाणित प्रोफ़ाइल दिखाई जाती है।",
    },
    wizard: {
      title: "AI स्मार्ट उत्पाद कैटलॉगर",
      steps: {
        photo: "1. फोटो स्टूडियो",
        voice: "2. आवाज व विवरण",
        price: "3. सही कीमत",
        publish: "4. समीक्षा व सेव",
      },
      openCamera: "कैमरा खोलें",
      capturePhoto: "फोटो खींचें",
      uploadPhoto: "फोटो अपलोड करें",
      useSample: "या नमूना फोटो चुनें",
      before: "पहले",
      after: "बाद में",
      backdropWhite: "साफ सफेद",
      backdropStone: "सॉफ्ट स्टोन",
      backdropLinen: "वॉर्म लिनन",
      backdropIce: "स्काई आइस",
      styleTitle: "फोटो स्टाइल",
      styleStudio: "साफ स्टूडियो फोटो",
      styleStudioSub: "कैटलॉग और GeM के लिए सादा बैकग्राउंड",
      styleLifestyle: "लाइफस्टाइल सीन",
      styleLifestyleSub: "असली उपयोग के माहौल में फोटो",
      styleAuto: "AI को चुनने दें",
      styleAutoSub: "सबसे बेहतर स्टूडियो और सीन",
      enhanceBtnLabel: "AI से फोटो बेहतर करें",
      progressUnderstanding: "आपके उत्पाद को समझ रहे हैं",
      progressSettingUp: "स्टूडियो तैयार कर रहे हैं",
      progressTaking: "फोटो ले रहे हैं",
      progressChecking: "मिला रहे हैं कि उत्पाद वैसा ही दिखे",
      badgeAiStudio: "AI स्टूडियो फोटो",
      badgeAiScene: "AI सीन फोटो",
      badgeAiCutout: "AI स्टूडियो कटआउट",
      badgeBasic: "बेसिक सुधार",
      checkSimilarity: "समानता जांचें",
      aiSceneSellerWarning: "जांच लें कि आपका असली उत्पाद बिल्कुल ऐसा ही दिखता है।",
      lifestyleCaption: "AI से तैयार दृश्य, उत्पाद वास्तविक फोटो जैसा दिखाया गया है",
      lifestyleThumbLabel: "लाइफस्टाइल सीन",
      primaryThumbLabel: "स्टूडियो फोटो",
      addToGallery: "गैलरी में जोड़ें",
      addedToGallery: "गैलरी में जोड़ा गया",
      tryAgain: "फिर से कोशिश करें",
      useOriginal: "मूल फोटो रखें",
      categoryMismatchPrompt: "यह {{category}} जैसा दिखता है। क्या श्रेणी बदलें?",
      switchBtn: "बदलें",
      warnLowConfidence: "उत्पाद साफ दिखाई नहीं दिया। इसे बीच में अच्छी रोशनी में रखकर दोबारा फोटो लें।",
      warnLifestyleRejected: "लाइफस्टाइल सीन ने उत्पाद का रूप बदल दिया था, इसलिए केवल साफ स्टूडियो फोटो रखी गई है।",
      warnAiRejectedCutout: "AI ने उत्पाद का रूप बदल दिया था, इसलिए साफ स्टूडियो कटआउट रखा गया है।",
      rateLimitCountdown: "अभी बहुत अधिक AI अनुरोध हो गए हैं। कृपया {{seconds}} सेकंड बाद फिर से कोशिश करें।",
      galleryNoteStep4: "स्टूडियो फोटो मुख्य लिस्टिंग और GeM इमेज के रूप में रहेगी।",
      analyzePhoto: "AI फोटो जांच",
      export1080: "1080px डाउनलोड",
      next: "अगला चरण",
      back: "पीछे",
      close: "बंद करें",
      voiceHeading: "अपने उत्पाद के बारे में बोलें या लिखें",
      voiceLanguageHint: "बोलने की भाषा",
      recordStart: "बोलने के लिए दबाएं",
      recordStop: "रिकॉर्डिंग रोकें",
      recordingNow: "सुन रहे हैं... स्पष्ट बोलें",
      transcribing: "आवाज को टेक्स्ट में बदला जा रहा है...",
      speechLiveHint: "लाइव स्पीच रिकॉग्निशन सक्रिय है। अपनी भाषा में बोलें।",
      speechFallbackHint: "GEMINI_API_KEY सक्रिय होने पर सर्वर ट्रांसक्रिप्शन काम करता है।",
      sampleVoice: "नमूना विवरण भरें",
      transcriptLabel: "आवाज से मिला / लिखा हुआ विवरण",
      transcriptPlaceholder: "सामग्री, बनाने की विधि, आकार, रंग और समय लिखें...",
      generateListing: "अंग्रेजी और हिंदी लिस्टिंग बनाएं",
      generating: "बना रहे हैं...",
      honestyNote: "सिर्फ आपके दिए गए तथ्य ही उपयोग किए जाते हैं। कोई जानकारी अपने आप नहीं जोड़ी जाती।",
      titleEnLabel: "शीर्षक (English)",
      titleHiLabel: "शीर्षक (हिन्दी)",
      descEnLabel: "विवरण (English)",
      descHiLabel: "विवरण (हिन्दी)",
      materialsLabel: "सामग्री",
      tagsLabel: "टैग्स",
      dimensionsLabel: "आकार / माप (यदि बताया हो)",
      techniqueLabel: "निर्माण तकनीक",
      hsnLabel: "HSN कोड",
      gemLabel: "श्रेणी",
      rawMaterialCost: "कच्चे माल का खर्च (₹)",
      laborHours: "बनाने का समय (घंटे)",
      hourlyRate: "मज़दूरी / घंटा (₹)",
      manufacturingExpenses: "निर्माण खर्च (₹)",
      packagingCost: "पैकिंग खर्च (₹)",
      transportCost: "परिवहन खर्च (₹)",
      calculatePrice: "उचित कीमत निकालें",
      suggestedPrice: "सुझाई गई बिक्री कीमत",
      wholesaleSuggested: "सुझाई गई थोक कीमत",
      fairRange: "उचित सीमा",
      acceptSuggested: "सुझाई गई कीमत चुनें",
      yourFinalPrice: "अंतिम बिक्री कीमत (₹)",
      yourWholesalePrice: "थोक कीमत (₹)",
      stockQty: "उपलब्ध स्टॉक",
      moqQty: "न्यूनतम ऑर्डर (MOQ)",
      productionDays: "डिलीवरी समय (दिन)",
      publishNow: "प्रकाशित करें",
      saveDraft: "ड्राफ्ट में सेव करें",
      publishSuccess: "उत्पाद आपके कैटलॉग में सेव हो गया!",
      guidanceHoldSteady: "स्थिर रखें",
      guidanceMoreLight: "रोशनी में जाएं",
      guidanceCenter: "उत्पाद को बीच में रखें",
      guidanceReady: "रोशनी अच्छी है",
      sampleTranscript: "यह जयपुर की हाथ से बनी नीले फूलों वाली ब्लू पॉटरी फूलदान है, ऊंचाई 10 इंच, बनाने में 9 घंटे लगे।",
      micBlocked: "माइक्रोफ़ोन अनुमति नहीं मिली। कृपया टाइप करें या नमूना विवरण चुनें।",
      cameraBlocked: "कैमरा उपलब्ध नहीं है। कृपया फोटो अपलोड करें।",
      noInventedWarning: "सेव करने से पहले हर जानकारी जांच लें।",
      liveSpeechActive: "लाइव आवाज से टेक्स्ट सक्रिय",
      editBeforeSave: "आगे बढ़ने से पहले आप कोई भी जानकारी बदल सकते हैं।",
    },
  },
  gu: {
    brandTag: "કારીગર સ્ટુડિયો",
    languageLabel: "ભાષા",
    switchToBuyer: "ખરીદદાર બજાર",
    partnerAdmin: "એડમિન પેનલ",
    backToHome: "હોમ પર જાઓ",
    nav: {
      dashboard: "ડેશબોર્ડ",
      products: "મારા ઉત્પાદનો",
      studio: "AI ફોટો સ્ટુડિયો",
      pricing: "ભાવ સહાયક",
      enquiries: "ખરીદદાર પૂછપરછ",
      orders: "ઓર્ડર",
      messages: "સંદેશા",
      analytics: "વિશ્લેષણ",
      profile: "વ્યવસાય પ્રોફાઇલ",
    },
    categories: {
      textile: "કાપડ અને હેન્ડલૂમ",
      pottery: "માટીકામ અને પોટરી",
      metalwork: "પિત્તળ અને ધાતુ",
      wood: "લાકડાનું કામ",
      jewelry: "હસ્તકલા ઘરેણાં",
    },
    status: {
      new: "નવી પૂછપરછ",
      countered: "ભાવ મોકલેલ",
      accepted: "સ્વીકૃત",
      declined: "નામંજૂર",
      confirmed: "બાકી",
      in_production: "પ્રક્રિયામાં",
      shipped: "મોકલી દીધેલ",
      completed: "પૂર્ણ",
      published: "પ્રકાશિત",
      draft: "ડ્રાફ્ટ",
      out_of_stock: "સ્ટોક પૂરો",
      queued_offline: "લોકલ સેવ",
      verified: "ચકાસાયેલ",
      pending: "સમીક્ષામાં",
      standard: "સામાન્ય",
    },
    common: {
      addNewProduct: "નવી વસ્તુ ઉમેરો",
      cancel: "રદ કરો",
      close: "બંધ કરો",
      save: "સેવ કરો",
      saved: "સેવ થઈ ગયું",
      edit: "ફેરફાર",
      delete: "કાઢી નાખો",
      apply: "લાગુ કરો",
      reset: "રીસેટ",
      undo: "પાછું લાવો",
      search: "શોધો",
      all: "બધા",
      loading: "લોડ થઈ રહ્યું છે...",
      units: "નંગ",
      perUnit: "/ નંગ",
      days: "દિવસ",
      hours: "કલાક",
      noData: "માહિતી ઉપલબ્ધ નથી",
      listen: "સાંભળો",
      stop: "બંધ કરો",
      viewDetails: "વિગત જુઓ",
      dismiss: "હટાવો",
      confirmDelete: "શું તમે આ ઉત્પાદન દૂર કરવા માંગો છો?",
      errorGeneric: "કંઈક ખોટું થયું. કૃપા કરીને ફરી પ્રયાસ કરો.",
      successGeneric: "સફળતાપૂર્વક અપડેટ થયું.",
      illustrativeTag: "સંદર્ભ માહિતી",
      aiActive: "AI સક્રિય",
      aiNotConfigured: "AI કી નથી",
    },
    dashboard: {
      greeting: "નમસ્તે",
      welcomeSub: "કેટલોગ, યોગ્ય ભાવ અને જથ્થાબંધ ખરીદદારો સાથે જોડાવા માટેનું તમારું ખાનગી ડિજિટલ મેનેજર.",
      welcomeVoice: "તમારા કારીગર સ્ટુડિયોમાં સ્વાગત છે. ફોટો અપલોડ કરો, તમારી ભાષામાં બોલો અને સીધા ખરીદદારો સાથે જોડાઓ.",
      kpis: {
        totalProducts: "કુલ ઉત્પાદનો",
        publishedProducts: "પ્રકાશિત ઉત્પાદનો",
        pendingEnquiries: "બાકી પૂછપરછ",
        activeOrders: "ચાલુ ઓર્ડર",
        monthlySales: "નોંધાયેલ વેચાણ",
        totalOrdersCompleted: "પૂર્ણ ઓર્ડર",
      },
      salesOverview: "વેચાણ સારાંશ",
      salesSubtitle: "તમારા પાકા અને પૂર્ણ ઓર્ડરો પર આધારિત",
      quickActions: "ઝડપી કાર્યો",
      qaCatalog: "સ્માર્ટ AI કેટલોગર",
      qaCatalogSub: "ફોટો અને અવાજથી EN અને HI લિસ્ટિંગ",
      qaStudio: "AI ફોટો સ્ટુડિયો",
      qaStudioSub: "બેકગ્રાઉન્ડ સાફ કરો અને ફોટો સુધારો",
      qaPricing: "ભાવ સહાયક",
      qaPricingSub: "ખર્ચ અને જથ્થાબંધ ભાવ ગણતરી",
      qaEnquiries: "ખરીદદાર પૂછપરછ",
      qaEnquiriesSub: "જવાબ આપો અને ઓર્ડરમાં ફેરવો",
      recentProducts: "તાજેતરના ઉત્પાદનો",
      viewAll: "બધા જુઓ",
      recentEnquiries: "તાજેતરની પૂછપરછ",
      aiTipsTitle: "AI વ્યવસાય સૂચનો",
      aiTipsSub: "તમારા ઉત્પાદનો અને પૂછપરછ આધારિત માર્ગદર્શન",
      alertsTitle: "સૂચનાઓ અને અપડેટ્સ",
      alertsEmpty: "તમે બધી સૂચનાઓ જોઈ લીધી છે.",
      noRecentProducts: "હજી કોઈ ઉત્પાદન નથી. ફોટો અને અવાજથી પ્રથમ ઉત્પાદન ઉમેરો.",
      noRecentEnquiries: "હજી કોઈ પૂછપરછ નથી. ઓર્ડર મેળવવા ઉત્પાદનો પ્રકાશિત કરો.",
      tipUnpublished: "તમારા {count} ઉત્પાદનો ડ્રાફ્ટમાં છે — તેને પ્રકાશિત કરો.",
      tipPendingEnquiry: "{count} નવી પૂછપરછ તમારા જવાબની રાહ જોઈ રહી છે.",
      tipLowStock: "{count} ઉત્પાદનોનો સ્ટોક ઓછો છે (5 થી ઓછો). સ્ટોક અપડેટ કરો.",
      tipStudioUpgrade: "ફોટોને સાફ અને આકર્ષક બનાવવા AI ફોટો સ્ટુડિયોનો ઉપયોગ કરો.",
    },
    products: {
      title: "મારા ઉત્પાદનો અને સ્ટોક",
      subtitle: "તમારા ઉત્પાદનો, સ્ટોક, જથ્થાબંધ ભાવ અને પ્રકાશન સ્થિતિ સંભાળો.",
      searchPlaceholder: "નામ, સામગ્રી અથવા પ્રકારથી શોધો...",
      allCategories: "બધી શ્રેણીઓ",
      allStatuses: "બધી સ્થિતિ",
      publishedOnly: "પ્રકાશિત",
      draftOnly: "ડ્રાફ્ટ",
      outOfStockOnly: "સ્ટોક પૂરો",
      gridView: "ગ્રિડ",
      listView: "યાદી",
      sellingPrice: "વેચાણ ભાવ",
      wholesalePrice: "જથ્થાબંધ ભાવ",
      material: "સામગ્રી",
      stock: "ઉપલબ્ધ જથ્થો",
      moq: "ઓછામાં ઓછો ઓર્ડર",
      publish: "પ્રકાશિત કરો",
      unpublish: "અપ્રકાશિત કરો",
      duplicate: "નકલ બનાવો",
      exportSchema: "એક્સપોર્ટ",
      editProduct: "ફેરફાર",
      emptyTitle: "કોઈ ઉત્પાદન મળ્યું નથી",
      emptyDesc: "ફિલ્ટર સાફ કરો અથવા નવું ઉત્પાદન ઉમેરો.",
      removedToast: "કેટલોગમાંથી દૂર કર્યું.",
      updatedToast: "ઉત્પાદન અપડેટ થયું.",
      deletedToast: "ઉત્પાદન કાઢી નાખ્યું.",
      editModalTitle: "ઉત્પાદન વિગત બદલો",
      titleEn: "ઉત્પાદન નામ (English)",
      titleHi: "ઉત્પાદન નામ (हिन्दी)",
      descEn: "વર્ણન (English)",
      descHi: "વર્ણન (हिन्दी)",
      materialsCsv: "સામગ્રી (અલ્પવિરામ સાથે)",
      dimensions: "માપ / સાઇઝ",
      productionDays: "બનાવવાનો સમય (દિવસ)",
      updateStock: "ઉપલબ્ધ નંગ",
      saveChanges: "ફેરફાર સેવ કરો",
      exportModalTitle: "B2B એક્સપોર્ટ પૂર્વાવલોકન",
      detailsModalTitle: "ઉત્પાદન વિગતો",
      hsnLabel: "HSN કોડ",
      gemLabel: "શ્રેણી",
      originalVsEnhanced: "લિસ્ટિંગ ફોટા",
      originalLabel: "મૂળ ફોટો",
      enhancedLabel: "સ્ટુડિયો ફોટો",
      validationTitleRequired: "કૃપા કરીને ઉત્પાદનનું નામ લખો.",
      validationPricePositive: "વેચાણ ભાવ શૂન્યથી વધારે હોવો જોઈએ.",
      inStockBadge: "ઉપલબ્ધ",
      lowStockBadge: "ઓછો સ્ટોક",
    },
    studio: {
      eyebrow: "AI પ્રોડક્ટ ફોટોગ્રાફી",
      title: "AI ફોટો સ્ટુડિયો",
      subtitle: "અસલ ફોટો લો અથવા અપલોડ કરો. ડિઝાઇન બદલ્યા વગર બેકગ્રાઉન્ડ સાફ કરો, પ્રકાશ સુધારો અને પહેલાં-પછીની સરખામણી કરો.",
      uploadBtn: "ફોટા અપલોડ કરો",
      uploadMultipleHint: "એક અથવા વધારે ફોટા પસંદ કરો",
      cameraBtn: "કેમેરા વાપરો",
      captureBtn: "ફોટો પાડો",
      cancelCamera: "રદ કરો",
      cameraError: "કેમેરા ઉપલબ્ધ નથી. કૃપા કરીને ફોટો અપલોડ કરો.",
      galleryLabel: "અપલોડ કરેલા ફોટા",
      catalogPicker: "મારા ઉત્પાદનોમાંથી",
      beforeLabel: "પહેલાં (BEFORE)",
      afterLabel: "પછી (AFTER)",
      viewSideBySide: "બાજુ-બાજુમાં",
      viewSlider: "સ્લાઇડર સરખામણી",
      editImageBtn: "ફોટો એડિટ કરો",
      closeEditorBtn: "એડિટિંગ પૂર્ણ",
      enhanceBtn: "ફોટો સુધારો",
      regenerateBtn: "ફરીથી સુધારો",
      aiCheckBtn: "AI ગુણવત્તા તપાસ",
      resetBtn: "રીસેટ કરો",
      undoBtn: "પાછલું",
      applyChangesBtn: "ફેરફાર લાગુ કરો",
      saveEnhancedBtn: "ઉત્પાદનમાં સેવ કરો",
      downloadBtn: "ડાઉનલોડ કરો",
      useForListingBtn: "લિસ્ટિંગ માટે વાપરો",
      useForNewListingBtn: "નવું લિસ્ટિંગ બનાવો",
      selectTargetProduct: "અપડેટ કરવા ઉત્પાદન પસંદ કરો",
      attachSuccess: "સુધારેલો ફોટો અલગથી સેવ થયો! મૂળ ફોટો સુરક્ષિત છે.",
      bgTitle: "સ્ટુડિયો બેકગ્રાઉન્ડ",
      bgWhite: "સાફ સફેદ",
      bgLinen: "વોર્મ લિનન",
      bgStone: "સોફ્ટ સ્ટોન",
      bgIce: "સ્કાય આઇસ",
      bgNone: "મૂળ રાખો",
      bgCleanupToggle: "બેકગ્રાઉન્ડ હટાવો અને બદલો",
      bgPreserveNote: "તમારી મૂળ વસ્તુનો આકાર, રંગ, ભરતકામ અને ડિઝાઇન સંપૂર્ણ સુરક્ષિત રહે છે.",
      cropRatio: "ક્રોપ સાઇઝ",
      cropZoom: "ઝૂમ / ક્રોપ",
      rotateLabel: "ફેરવો",
      rotateLeft: "ડાબે ફેરવો",
      rotateRight: "જમણે ફેરવો",
      brightness: "પ્રકાશ (Brightness)",
      contrast: "કોન્ટ્રાસ્ટ",
      saturation: "રંગ ચમક",
      sharpness: "સ્પષ્ટતા",
      processing: "પ્રક્રિયા ચાલુ...",
      apiNoticeTitle: "એન્હાન્સમેન્ટ એન્જિન સ્થિતિ",
      apiConfiguredNote: "ફોટો તપાસ માટે Gemini Vision AI સક્રિય છે. મૂળ ડિઝાઇન બચાવવા બેકગ્રાઉન્ડ સફાઈ, પ્રકાશ, ક્રોપ અને રોટેશન ડિવાઇસ પર થાય છે.",
      apiUnavailableNote: "બાહ્ય AI બેકગ્રાઉન્ડ રિમૂવલ API (GEMINI_API_KEY) ઉપલબ્ધ નથી. હાલમાં ઓન-ડિવાઇસ કેનવાસ એડિટિંગ ચાલુ છે. મૂળ ફોટો ક્યારેય બદલાતો નથી.",
      aiFeedbackTitle: "AI ફોટો ગુણવત્તા સલાહ",
      noImageYet: "શરૂ કરવા ફોટો અપલોડ કરો અથવા પાડો.",
      export1080: "1080px ડાઉનલોડ",
      export600: "600px ડાઉનલોડ",
      presetsTitle: "ઝડપી સ્ટુડિયો લુક",
      presetCleanWhite: "સાફ સફેદ",
      presetWarmLinen: "વોર્મ લિનન",
      presetSoftStone: "સોફ્ટ સ્ટોન",
      presetSkyStudio: "સ્કાય સ્ટુડિયો",
      historyLabel: "મૂળ ફોટો સુરક્ષિત રહે છે",
      unsavedChanges: "અસુરક્ષિત ફેરફારો",
      editsApplied: "ફેરફારો લાગુ થઈ ગયા.",
      uploadValidation: "કૃપા કરીને યોગ્ય ઇમેજ ફાઇલ (JPG, PNG, WebP) પસંદ કરો.",
    },
    pricing: {
      eyebrow: "પારદર્શક ખર્ચ ગણતરી",
      title: "AI ભાવ સહાયક",
      subtitle: "કાચા માલ, મહેનત, પેકિંગ અને પરિવહન ખર્ચ નાખીને યોગ્ય વેચાણ અને જથ્થાબંધ ભાવ જાણો.",
      selectProduct: "મારા ઉત્પાદનમાંથી લો",
      manualEntryOption: "— નવી વસ્તુની ગણતરી —",
      rawMaterialCost: "કાચા માલનો ખર્ચ (₹)",
      laborCost: "મજૂરી દર (₹ / કલાક)",
      laborHours: "બનાવવાનો સમય (કલાક)",
      hourlyRate: "પ્રતિ કલાક મજૂરી (₹)",
      manufacturingExpenses: "બનાવટ / અન્ય ખર્ચ (₹)",
      packagingCost: "પેકિંગ ખર્ચ (₹)",
      transportCost: "પરિવહન ખર્ચ (₹)",
      desiredProfitMargin: "ઇચ્છિત નફો (%)",
      minOrderQty: "ઓછામાં ઓછો ઓર્ડર (MOQ)",
      totalProductionCost: "કુલ ઉત્પાદન ખર્ચ",
      calculateBtn: "યોગ્ય ભાવ ગણો",
      calculating: "ગણતરી ચાલુ...",
      suggestedSellingPrice: "સૂચવેલો વેચાણ ભાવ",
      estimatedProfit: "અંદાજિત નફો / નંગ",
      profitMargin: "નફાનું માર્જિન",
      wholesalePrice: "જથ્થાબંધ ભાવ",
      fairRange: "યોગ્ય ભાવ રેન્જ",
      costBreakdownTitle: "ખર્ચ અને નફાની વિગત",
      materialShort: "માલ",
      laborShort: "મજૂરી",
      mfgShort: "અન્ય ખર્ચ",
      packShipShort: "પેકિંગ/ટ્રાન્સ.",
      profitShort: "નફો",
      bulkTitle: "જથ્થાબંધ ડિસ્કાઉન્ટ સૂચનો",
      bulkDiscountOff: "છૂટ",
      explanationTitle: "આ ભાવ કેવી રીતે ગણાયો",
      comparablesTitle: "સમાન સંદર્ભ વસ્તુઓ",
      noComparables: "કોઈ સંદર્ભ વસ્તુ ઉપલબ્ધ નથી.",
      finalPriceLabel: "અંતિમ વેચાણ ભાવ (₹)",
      finalWholesaleLabel: "અંતિમ જથ્થાબંધ ભાવ (₹)",
      savePriceBtn: "ભાવ ઉત્પાદનમાં સેવ કરો",
      savedPriceMsg: "ભાવ સેવ થઈ ગયો.",
      readyTitle: "પારદર્શક ભાવ કેલ્ક્યુલેટર",
      readyDesc: "તમારો સાચો ખર્ચ ભરો. અંતિમ ભાવ નક્કી કરવાનો નિર્ણય હંમેશા તમારો રહે છે.",
      validationPositive: "ખર્ચ શૂન્ય અથવા વધારે હોવો જોઈએ.",
    },
    enquiries: {
      title: "B2B ખરીદદાર પૂછપરછ",
      subtitle: "આવેલી વિનંતીઓ જુઓ, ભાવ મોકલો, સ્વીકારો કે ના પાડો અને ઓર્ડરમાં ફેરવો.",
      tabAll: "બધી",
      tabNew: "નવી",
      tabCountered: "ભાવ મોકલેલ",
      tabAccepted: "સ્વીકૃત",
      tabDeclined: "નામંજૂર",
      buyerLabel: "ખરીદદાર / કંપની",
      requestedQty: "માંગેલ જથ્થો",
      requestedPrice: "માંગેલ ભાવ",
      enquiryDate: "તારીખ",
      totalValue: "અંદાજિત કુલ",
      acceptBtn: "સ્વીકારો",
      convertToOrderBtn: "ઓર્ડર બનાવો",
      sendQuoteBtn: "ભાવ મોકલો",
      rejectBtn: "ના પાડો",
      viewHistory: "વાતચીત ઇતિહાસ",
      emptyTitle: "કોઈ પૂછપરછ નથી",
      emptyDesc: "ઉત્પાદનોને યોગ્ય ભાવ સાથે પ્રકાશિત રાખો.",
      quoteModalTitle: "ખરીદદારને ભાવ મોકલો",
      quotePriceLabel: "નંગ દીઠ ભાવ (₹)",
      timelineLabel: "બનાવવાનો સમય (દિવસ)",
      noteLabel: "ખરીદદાર માટે સંદેશ",
      notePlaceholder: "પેકિંગ, સમય અથવા ડિસ્કાઉન્ટની માહિતી લખો...",
      sendOfferBtn: "ભાવ મોકલો",
      acceptedToast: "પૂછપરછ સ્વીકારાઈ અને ઓર્ડર બની ગયો.",
      rejectedToast: "પૂછપરછ નામંજૂર થઈ.",
      counterSentToast: "ભાવ મોકલી દેવાયો.",
      defaultAcceptMsg: "વિનંતી સ્વીકારેલ છે. ઉત્પાદન શરૂ કરીએ છીએ.",
      defaultDeclineMsg: "હાલમાં આ વિનંતી પૂર્ણ કરવી શક્ય નથી.",
      yourResponse: "તમારો જવાબ",
    },
    orders: {
      title: "ઓર્ડર વ્યવસ્થાપન",
      subtitle: "પાકા ઓર્ડરોને બાકી, પ્રક્રિયામાં, મોકલેલ અને પૂર્ણ તબક્કામાં સંભાળો.",
      tabAll: "બધા ઓર્ડર",
      tabPending: "બાકી",
      tabProcessing: "પ્રક્રિયામાં",
      tabDispatched: "મોકલેલ",
      tabCompleted: "પૂર્ણ",
      orderNumber: "ઓર્ડર નંબર",
      buyer: "ખરીદદાર કંપની",
      deliveryLocation: "ડિલિવરી સ્થળ",
      orderTotal: "કુલ રકમ",
      markProcessing: "પ્રક્રિયા શરૂ કરો",
      markDispatched: "મોકલેલ બતાવો",
      markCompleted: "પૂર્ણ બતાવો",
      emptyTitle: "આ તબક્કામાં કોઈ ઓર્ડર નથી",
      emptyDesc: "સ્વીકૃત પૂછપરછ આપોઆપ અહીં ઓર્ડર તરીકે દેખાય છે.",
      updatedToast: "ઓર્ડર સ્થિતિ અપડેટ થઈ.",
    },
    messages: {
      title: "ખરીદદાર સંદેશા",
      subtitle: "ખરીદદારો સાથે સીધી વાતચીત કરો અને સંદેશાનું ભાષાંતર કરો.",
      placeholder: "તમારી ભાષામાં જવાબ લખો...",
      sendBtn: "મોકલો",
      translateBtn: "ભાષાંતર",
      translating: "ભાષાંતર ચાલુ...",
      emptyText: "હજી કોઈ સંદેશો નથી.",
      youLabel: "તમે",
      buyerLabel: "ખરીદદાર",
      translateUnavailable: "લાઇવ ભાષાંતર માટે સર્વર પર GEMINI_API_KEY જરૂરી છે.",
    },
    analytics: {
      title: "વ્યવસાય વિશ્લેષણ",
      subtitle: "તમારા ઉત્પાદનો, પૂછપરછ અને ઓર્ડરોનો સારાંશ.",
      productViews: "ઉત્પાદન જોવાયા",
      totalEnquiries: "કુલ પૂછપરછ",
      confirmedOrders: "પાકા ઓર્ડર",
      avgOrderValue: "સરેરાશ ઓર્ડર મૂલ્ય",
      trendTitle: "માસિક ઓર્ડર મૂલ્ય",
      noRevenueData: "ચાર્ટ જોવા ઓર્ડર સ્વીકારો.",
      categoryBreakdown: "શ્રેણી મુજબ તમારા ઉત્પાદનો",
    },
    profile: {
      title: "વ્યવસાય પ્રોફાઇલ",
      subtitle: "ફક્ત તમારી પોતાની વ્યવસાયિક માહિતી અપડેટ કરો.",
      businessName: "વ્યવસાય / વર્કશોપનું નામ",
      artisanName: "કારીગરનું પૂરું નામ",
      locationLabel: "ક્લસ્ટર / શહેર",
      stateLabel: "રાજ્ય",
      craftSpecialisation: "હસ્તકલા વિશેષતા",
      businessDesc: "વ્યવસાયનું વર્ણન",
      yearsExperience: "અનુભવ (વર્ષ)",
      productsManufactured: "બનાવાતી વસ્તુઓ",
      productionCapacity: "માસિક ઉત્પાદન ક્ષમતા",
      contactPhone: "સંપર્ક નંબર",
      certifications: "પ્રમાણપત્રો (જો હોય તો)",
      certificationsPlaceholder: "દા.ત. GI ટેગ, હેન્ડલૂમ માર્ક (ખાલી રાખી શકો)",
      avatarUpload: "વ્યવસાય ફોટો બદલો",
      saveBtn: "પ્રોફાઇલ સેવ કરો",
      savedToast: "પ્રોફાઇલ અપડેટ થઈ.",
      validationNameRequired: "કારીગરનું નામ જરૂરી છે.",
      privacyNote: "અહીં ફક્ત તમારી પોતાની પ્રોફાઇલ બતાવવામાં આવે છે.",
    },
    wizard: {
      title: "AI સ્માર્ટ કેટલોગર",
      steps: {
        photo: "1. ફોટો સ્ટુડિયો",
        voice: "2. અવાજ અને વિગત",
        price: "3. યોગ્ય ભાવ",
        publish: "4. સમીક્ષા અને સેવ",
      },
      openCamera: "કેમેરા ખોલો",
      capturePhoto: "ફોટો પાડો",
      uploadPhoto: "ફોટો અપલોડ કરો",
      useSample: "અથવા નમૂના ફોટો લો",
      before: "પહેલાં",
      after: "પછી",
      backdropWhite: "સાફ સફેદ",
      backdropStone: "સોફ્ટ સ્ટોન",
      backdropLinen: "વોર્મ લિનન",
      backdropIce: "સ્કાય આઇસ",
      styleTitle: "ફોટો સ્ટાઇલ",
      styleStudio: "સાફ સ્ટુડિયો ફોટો",
      styleStudioSub: "કેટલોગ અને GeM માટે સાદું બેકગ્રાઉન્ડ",
      styleLifestyle: "લાઇફસ્ટાઇલ સીન",
      styleLifestyleSub: "વાસ્તવિક ઉપયોગના વાતાવરણમાં ફોટો",
      styleAuto: "AI ને પસંદ કરવા દો",
      styleAutoSub: "શ્રેષ્ઠ સ્ટુડિયો અને સીન",
      enhanceBtnLabel: "AI થી ફોટો સારો બનાવો",
      progressUnderstanding: "તમારા ઉત્પાદનને સમજી રહ્યા છીએ",
      progressSettingUp: "સ્ટુડિયો તૈયાર કરી રહ્યા છીએ",
      progressTaking: "ફોટો પાડી રહ્યા છીએ",
      progressChecking: "ખાતરી કરી રહ્યા છીએ કે ઉત્પાદન એ જ છે",
      badgeAiStudio: "AI સ્ટુડિયો ફોટો",
      badgeAiScene: "AI સીન ફોટો",
      badgeAiCutout: "AI સ્ટુડિયો કટઆઉટ",
      badgeBasic: "બેઝિક સુધારો",
      checkSimilarity: "સમાનતા ચકાસો",
      aiSceneSellerWarning: "ખાતરી કરો કે તમારું અસલ ઉત્પાદન આના જેવું જ દેખાય છે.",
      lifestyleCaption: "AI થી બનાવેલ દૃશ્ય, ઉત્પાદન અસલ ફોટા મુજબ બતાવાયું છે",
      lifestyleThumbLabel: "લાઇફસ્ટાઇલ સીન",
      primaryThumbLabel: "સ્ટુડિયો ફોટો",
      addToGallery: "ગેલેરીમાં ઉમેરો",
      addedToGallery: "ગેલેરીમાં ઉમેરાયું",
      tryAgain: "ફરી પ્રયાસ કરો",
      useOriginal: "મૂળ ફોટો રાખો",
      categoryMismatchPrompt: "આ {{category}} જેવું લાગે છે. શ્રેણી બદલવી છે?",
      switchBtn: "બદલો",
      warnLowConfidence: "ઉત્પાદન સ્પષ્ટ દેખાયું નથી. તેને વચ્ચે સારા પ્રકાશમાં રાખીને ફરી ફોટો લો.",
      warnLifestyleRejected: "લાઇફસ્ટાઇલ સીનથી ઉત્પાદન બદલાઈ ગયું હતું, એટલે માત્ર સાફ સ્ટુડિયો ફોટો રાખવામાં આવ્યો છે.",
      warnAiRejectedCutout: "AI થી ઉત્પાદન બદલાઈ ગયું હતું, એટલે સાફ સ્ટુડિયો કટઆઉટ રાખવામાં આવ્યો છે.",
      rateLimitCountdown: "અત્યારે વધુ AI વિનંતીઓ થઈ છે. કૃપા કરીને {{seconds}} સેકન્ડ પછી ફરી પ્રયાસ કરો.",
      galleryNoteStep4: "સ્ટુડિયો ફોટો મુખ્ય લિસ્ટિંગ અને GeM ઇમેજ તરીકે રહેશે.",
      analyzePhoto: "AI ફોટો તપાસ",
      export1080: "1080px ડાઉનલોડ",
      next: "આગળ વધો",
      back: "પાછળ",
      close: "બંધ કરો",
      voiceHeading: "તમારા ઉત્પાદન વિશે બોલો અથવા લખો",
      voiceLanguageHint: "બોલવાની ભાષા",
      recordStart: "બોલવા માટે દબાવો",
      recordStop: "રેકોર્ડિંગ બંધ કરો",
      recordingNow: "સાંભળી રહ્યું છે...",
      transcribing: "અવાજને લખાણમાં ફેરવી રહ્યું છે...",
      speechLiveHint: "લાઇવ સ્પીચ રેકગ્નિશન ચાલુ છે. તમારી ભાષામાં બોલો.",
      speechFallbackHint: "GEMINI_API_KEY હોય ત્યારે સર્વર ટ્રાન્સક્રિપ્શન કામ કરે છે.",
      sampleVoice: "નમૂના વિગત ભરો",
      transcriptLabel: "અવાજથી મળેલી / લખેલી વિગત",
      transcriptPlaceholder: "સામગ્રી, રીત, માપ, રંગ અને સમય લખો...",
      generateListing: "અંગ્રેજી અને હિન્દી લિસ્ટિંગ બનાવો",
      generating: "બનાવી રહ્યું છે...",
      honestyNote: "ફક્ત તમે આપેલી હકીકતો જ વાપરવામાં આવે છે.",
      titleEnLabel: "શીર્ષક (English)",
      titleHiLabel: "શીર્ષક (हिन्दी)",
      descEnLabel: "વર્ણન (English)",
      descHiLabel: "વર્ણન (हिन्दी)",
      materialsLabel: "સામગ્રી",
      tagsLabel: "ટેગ્સ",
      dimensionsLabel: "માપ (જો જણાવ્યું હોય)",
      techniqueLabel: "બનાવવાની રીત",
      hsnLabel: "HSN કોડ",
      gemLabel: "શ્રેણી",
      rawMaterialCost: "કાચા માલનો ખર્ચ (₹)",
      laborHours: "બનાવવાનો સમય (કલાક)",
      hourlyRate: "મજૂરી / કલાક (₹)",
      manufacturingExpenses: "અન્ય ખર્ચ (₹)",
      packagingCost: "પેકિંગ ખર્ચ (₹)",
      transportCost: "પરિવહન ખર્ચ (₹)",
      calculatePrice: "યોગ્ય ભાવ ગણો",
      suggestedPrice: "સૂચવેલો વેચાણ ભાવ",
      wholesaleSuggested: "જથ્થાબંધ ભાવ",
      fairRange: "યોગ્ય રેન્જ",
      acceptSuggested: "સૂચવેલ ભાવ વાપરો",
      yourFinalPrice: "અંતિમ વેચાણ ભાવ (₹)",
      yourWholesalePrice: "જથ્થાબંધ ભાવ (₹)",
      stockQty: "ઉપલબ્ધ સ્ટોક",
      moqQty: "ઓછામાં ઓછો ઓર્ડર (MOQ)",
      productionDays: "તૈયાર સમય (દિવસ)",
      publishNow: "પ્રકાશિત કરો",
      saveDraft: "ડ્રાફ્ટ સેવ કરો",
      publishSuccess: "ઉત્પાદન કેટલોગમાં સેવ થઈ ગયું!",
      guidanceHoldSteady: "સ્થિર રાખો",
      guidanceMoreLight: "પ્રકાશમાં જાઓ",
      guidanceCenter: "વસ્તુ વચ્ચે રાખો",
      guidanceReady: "પ્રકાશ સરસ છે",
      sampleTranscript: "આ કચ્છની હાથભરત કરેલી ઊની શાલ છે, કાચનું કામ અને 2 મીટર લંબાઈ છે, બનાવવામાં 28 કલાક લાગ્યા છે.",
      micBlocked: "માઇક્રોફોન પરવાનગી નથી મળી. કૃપા કરીને લખો.",
      cameraBlocked: "કેમેરા ઉપલબ્ધ નથી. ફોટો અપલોડ કરો.",
      noInventedWarning: "સેવ કરતાં પહેલાં દરેક વિગત તપાસો.",
      liveSpeechActive: "લાઇવ અવાજથી લખાણ ચાલુ",
      editBeforeSave: "આગળ વધતા પહેલાં કોઈપણ વિગત બદલી શકો છો.",
    },
  },
};

export function interpolate(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template
  );
}
