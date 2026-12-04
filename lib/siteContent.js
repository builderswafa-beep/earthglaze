/**
 * EarthGlaze Natural Skincare - Master Site Content Store
 * Provides default CMS data and local synchronization for dynamic editing
 * of all pages, sections, bullet points, text, and imagery via Admin Dashboard.
 */

export const DEFAULT_SITE_CONTENT = {
  home: {
    hero: {
      eyebrow: 'Natural Skincare',
      title: 'Skincare That Feels',
      rotating_words: ['Artisanal.', 'Natural.', 'Pure.', 'Radiant.', 'Personal.'],
      carousel_product_ids: ['goat-milk-soap', 'manjistha-soap', 'neem-soap', 'beetroot-lip-balm'],
      carousel_items: [
        { id: 'goat-milk-soap', product_id: 'goat-milk-soap', closed_image: '', open_image: '', link: '/product?id=goat-milk-soap', enabled: true },
        { id: 'manjistha-soap', product_id: 'manjistha-soap', closed_image: '', open_image: '', link: '/product?id=manjistha-soap', enabled: true },
        { id: 'neem-soap', product_id: 'neem-soap', closed_image: '', open_image: '', link: '/product?id=neem-soap', enabled: true },
        { id: 'beetroot-lip-balm', product_id: 'beetroot-lip-balm', closed_image: '', open_image: '', link: '/product?id=beetroot-lip-balm', enabled: true },
      ],
      carousel_card_1_closed_image: '',
      carousel_card_1_open_image: '',
      carousel_card_2_closed_image: '',
      carousel_card_2_open_image: '',
      carousel_card_3_closed_image: '',
      carousel_card_3_open_image: '',
      carousel_card_4_closed_image: '',
      carousel_card_4_open_image: '',
      subtitle: 'Nature-powered skincare crafted with pure ingredients for healthy, glowing skin — made just for you.',
      cta_primary_label: 'Explore Our Range',
      cta_primary_link: '/shop',
      cta_secondary_label: 'Our Story',
      cta_secondary_link: '/story',
      bg_image: '/assets/hero_apothecary_stage_backdrop.jpg',
      mobile_bg_image: '/assets/hero_apothecary_stage_backdrop.jpg',
      mortar_image: '/assets/hero_mortar_prop_transparent.png',
      bottle_image: '/assets/hero_bottle_prop_transparent.png',
      carousel_autoplay: true,
      carousel_interval_ms: 4800,
      image_scale: 100,
      image_offset_y: 0,
      points: [
        { id: 1, text: '100% Ayurvedic & Herbal Formulations', icon: '🌿' },
        { id: 2, text: 'Cold-Pressed Actives without Fillers', icon: '🥥' },
        { id: 3, text: 'Zero Sulfates, Parabens or Toxins', icon: '✨' },
        { id: 4, text: 'Ethically Handcrafted in Small Batches', icon: '🏺' }
      ]
    },
    trust_strip: {
      enabled: true,
      badge_text: 'Clean Skincare Guarantee',
      points: [
        { id: 1, title: '100% Natural', subtitle: 'Wild-harvested herbal botanicals', icon: '🌿', enabled: true },
        { id: 2, title: 'Ayurvedic Formulation', subtitle: 'Centuries of classical wisdom', icon: '🍃', enabled: true },
        { id: 3, title: 'No Harsh Chemicals', subtitle: 'Zero sulfates, silicones or parabens', icon: '✨', enabled: true },
        { id: 4, title: 'Cruelty Free', subtitle: 'Never tested on animals', icon: '🐰', enabled: true }
      ]
    },
    combo: {
      enabled: true,
      available: true,
      eyebrow: 'SIGNATURE GIFT TRIO',
      title: 'The Botanical Combo Offer',
      subtitle: 'Complete Natural Care Set — Pure botanical formulations crafted for daily glow, softness, and care.',
      price: 799,
      original_price: 898,
      discount_label: 'Save ₹99 (11% OFF)',
      included_product_ids: ['manjistha-soap', 'goat-milk-soap', 'beetroot-lip-balm'],
      image_closed: '/assets/botanical_combo_original_soaps_closed.png',
      image_open: '/assets/botanical_combo_original_soaps_open.png',
      manjistha_closed_image: '/assets/manjistha_closed_box.png',
      manjistha_open_image: '/assets/manjistha_open_box.png',
      goat_milk_closed_image: '/assets/goatmilksoap_close_box.png',
      goat_milk_open_image: '/assets/goatmilksoap_open_box.png',
      beetroot_closed_image: '/assets/lip_balm_closed_box.png',
      beetroot_open_image: '/assets/lipbalmopenbox.png',
      cta_primary_label: 'Buy Combo Now',
      cta_primary_link: '#combo',
      points: [
        { id: 1, text: '1x Manjistha Brightening Soap (100g)', icon: '🌿' },
        { id: 2, text: '1x Ultra-Nourishing Goat Milk Soap (100g)', icon: '🥛' },
        { id: 3, text: '1x Ruby Tint Beetroot Lip Butter (15g)', icon: '💄' },
        { id: 4, text: 'Exclusive Keepsake Luxury Gift Box included', icon: '🎁' }
      ]
    },
    about: {
      enabled: true,
      eyebrow: 'About Us',
      title: 'The Natural Choice for Healthier Skin',
      description: 'EarthGlaze is a nature-inspired skincare brand that blends pure, skin-loving ingredients with modern care to keep your skin healthy, radiant and naturally beautiful.',
      promise: 'Crafted without synthetic fillers, microplastics, or artificial dyes. Every single batch is lovingly cured and tested.',
      image: '/assets/about-img.png',
      cta_primary_label: 'Learn More',
      cta_primary_link: '/about',
      points: [
        { id: 1, title: 'Pure Ingredients', desc: 'Sourced directly from organic farms', icon: '🌿' },
        { id: 2, title: 'Handcrafted With Care', desc: 'Cold-processed to retain bio-actives', icon: '🏺' },
        { id: 3, title: 'Gentle on All Skin', desc: 'Dermatologically balanced for daily harmony', icon: '💧' }
      ]
    },
    favourites: {
      enabled: true,
      eyebrow: 'Pure Botanical Formulation',
      title: 'Customer Favourites',
      subtitle: 'Handcrafted in small batches with cold-pressed oils & pure herbs — hover or tap a card to unbox.',
      featured_product_ids: ['manjistha-soap', 'goat-milk-soap', 'beetroot-lip-balm'],
      disabled_product_ids: [],
      image_overrides: {},
      filters: [
        { id: 'all', label: 'All Favourites', category: 'all' },
        { id: 'Soaps', label: 'Artisanal Soaps', category: 'Soaps' },
        { id: 'Lip Care', label: 'Lip Care', category: 'Lip Care' }
      ],
      combo_banner: {
        enabled: true,
        badge: 'Value Trio Bundle',
        title: 'Complete Natural Care Set',
        subtitle: 'All 3 handcrafted botanical favourites together in one keepsake box.',
        price: 799,
        original_price: 898,
        cta_label: 'Add Complete Set'
      },
      points: [
        { id: 1, title: 'Bestseller Manjistha', desc: 'Purifies skin & gives an authentic herbal glow', icon: '👑' },
        { id: 2, title: 'Top Rated Goat Milk', desc: 'Deeply nourishes & soothes delicate skin barriers', icon: '★' },
        { id: 3, title: 'Ruby Beetroot Balm', desc: 'Naturally tinted, ultra-supple moisturizing balm', icon: '💄' }
      ]
    },
    newly_launched: {
      enabled: true,
      product_id: 'beetroot-lip-balm',
      eyebrow: 'Newly Launched • Small-Batch 15g',
      title: 'Beetroot Lip Balm',
      subtitle: 'A luscious, velvety lip balm made with slow-infused fresh organic beetroot extract. It deeply nourishes, restores natural color and keeps your lips soft, smooth and naturally healthy.',
      price: 249,
      original_price: 299,
      discount_label: '15% OFF',
      rating: '★ 4.9 (334 reviews)',
      banner_image: '/assets/banner_newly_leaves.png',
      image_closed: '/assets/lip_balm_closed_box.png',
      image_open: '/assets/lipbalmopenbox.png',
      cta_primary_label: 'Explore the New Range',
      cta_primary_link: '/shop',
      points: [
        { id: 1, title: 'Deep Hydration', desc: 'Infused with cold-pressed botanical oils', icon: '🍃' },
        { id: 2, title: 'Natural Tint', desc: 'Fresh beetroot extract provides a ruby glow', icon: '✨' },
        { id: 3, title: 'Chemical Free', desc: 'Zero synthetic dyes, petroleum, or parabens', icon: '⚗️' }
      ]
    },
    reviews: {
      enabled: true,
      eyebrow: 'Customer Reviews',
      title: 'Loved by Our Customers',
      subtitle: 'Real feedback from verified customers who love EarthGlaze botanical formulations.',
      points: [
        { id: 1, name: 'Ayesha N.', rating: 5, product: 'Goat Milk Soap', comment: 'My skin feels so clean and naturally soft after using the Goat Milk Soap!', icon: '⭐' },
        { id: 2, name: 'Rizwan K.', rating: 5, product: 'Manjistha Soap', comment: 'The Manjistha Soap really improved my skin tone. Totally love it!', icon: '⭐' },
        { id: 3, name: 'Hiba S.', rating: 5, product: 'Beet Root Lip Balm', comment: 'The Beet Root Lip Balm keeps my lips soft, smooth and naturally pink.', icon: '⭐' },
        { id: 4, name: 'Faizal M.', rating: 5, product: 'Herbal Daily Care', comment: 'Gentle, herbal and perfect for daily use. Highly recommended!', icon: '⭐' },
        { id: 5, name: 'Pooja R.', rating: 5, product: 'Neem Soap', comment: 'The Neem Soap completely calmed my breakouts and redness. It feels deeply detoxifying yet never dries out my skin.', icon: '⭐' },
        { id: 6, name: 'Zainab M.', rating: 5, product: 'The Botanical Combo', comment: 'Ordered the Botanical Combo gift set for my sister. The packaging, artisanal finish, and herbal aroma are pure luxury!', icon: '⭐' },
        { id: 7, name: 'Karthik S.', rating: 5, product: 'Beet Root Lip Balm', comment: 'Authentic natural formulation without harsh chemicals. The beetroot tint is subtle, hydrating, and lasts all day.', icon: '⭐' }
      ]
    },
    faq: {
      enabled: true,
      eyebrow: 'Got Questions?',
      title: 'Frequently Asked Questions',
      subtitle: 'Everything you need to know about our handcrafted ayurvedic botanicals, ingredients, orders, and delivery.',
      points: [
        { id: 1, title: 'What makes EarthGlaze soaps different from commercial soaps?', desc: 'Unlike mass-manufactured soaps that strip skin with detergents and synthetic lathering agents, our soaps are 100% cold-processed using organic cold-pressed plant oils and traditional Ayurvedic herbal decoctions.' },
        { id: 2, title: 'Are EarthGlaze products suitable for sensitive skin?', desc: 'Yes, our Goat Milk Soap and Beetroot Balm are specifically formulated with hypoallergenic, gentle botanicals without synthetic fragrance.' },
        { id: 3, title: 'How long does one artisanal soap bar last?', desc: 'Because our soaps are cold-processed and cured for 4 weeks, one bar typically lasts 3 to 4 weeks with daily use when kept on a draining soap dish.' },
        { id: 4, title: 'Do you use palm oil or chemical hardeners?', desc: 'No. We do not use palm oil, animal tallow, or chemical hardeners. Our firmness comes naturally from coconut oil, shea butter, and extensive air-curing.' },
        { id: 5, title: 'How do I track my order after purchasing?', desc: 'You will receive an instant SMS and email with your tracking number, and you can also track your parcel in real-time on our Track Order page.' }
      ]
    }
  },
  about: {
    hero: {
      eyebrow: 'Our Roots',
      title: 'The EarthGlaze Story',
      subtitle: 'Born from an unyielding belief that real skincare should be as honest, pure, and grounded as the earth beneath our feet.',
      bg_image: '/assets/about_hero_seamless_hd.png'
    },
    philosophy: {
      eyebrow: 'Our Philosophy',
      title: 'Handcrafted in Kasaragod, Made for Everyone',
      description: 'Every bar and balm begins in our boutique workshop where time-tested Ayurvedic herbs are blended by hand with unrefined oils.',
      image: '/assets/about_hands_mortar_perfect.png',
      points: [
        { id: 1, title: 'Ethical Sourcing', desc: 'Supporting local tribal and organic farmers', icon: '🌱' },
        { id: 2, title: 'Cold Process Method', desc: 'Preserving raw enzymes and botanical potency', icon: '❄️' },
        { id: 3, title: 'Earth Conscious', desc: '100% biodegradable, plastic-free packaging', icon: '♻️' }
      ]
    },
    values: {
      eyebrow: 'Our Four Pillars',
      title: 'The Principles That Guide Every Formulation',
      points: [
        { id: 1, title: 'Transparency', desc: 'Every ingredient is clearly disclosed without hidden chemical names', icon: '🔍' },
        { id: 2, title: 'Purity First', desc: 'Never diluted with water, silicones, or synthetic foaming agents', icon: '💧' },
        { id: 3, title: 'Ancient Wisdom', desc: 'Formulated in accordance with classical Ayurvedic balance', icon: '📜' },
        { id: 4, title: 'Cruelty-Free', desc: 'Tested on human skincare lovers, never on animals', icon: '🐰' }
      ]
    },
    mission_vision: {
      enabled: true,
      mission_title: 'Our Mission',
      mission_desc: 'To craft honest, small-batch Ayurvedic skincare that nourishes skin naturally without synthetic fillers or harsh detergents.',
      vision_title: 'Our Vision',
      vision_desc: 'To make pure, earth-conscious botanical rituals a trusted daily habit in every Indian household.'
    },
    promise_banner: {
      enabled: true,
      title: 'Our Pure Botanical Promise',
      subtitle: '100% cold-processed, cruelty-free, and free from sulfates, parabens, and artificial dyes.',
      image: '/assets/about_hero_seamless_hd.png'
    },
    cta_banner: {
      enabled: true,
      title: 'Discover Our Natural Care',
      subtitle: 'Explore handcrafted soaps and botanical lip balms formulated for healthy, glowing skin.',
      cta_label: 'Shop Collection',
      cta_link: '/shop'
    }
  },
  story: {
    hero: {
      eyebrow: 'Artisanal Heritage',
      title: 'Our Heritage & Journey',
      subtitle: 'How an ancient family recipe became Kerala’s most cherished botanical skincare ritual.',
      image: '/assets/about-img.png',
      points: [
        { id: 1, title: '2022', desc: 'First experimental batch made in a family kitchen' },
        { id: 2, title: '2024', desc: 'Artisanal workshop established in Kasaragod' },
        { id: 3, title: '2026', desc: 'Over 10,000 satisfied skincare devotees across India' }
      ]
    }
  },
  shop: {
    hero: {
      enabled: true,
      eyebrow: 'Store Catalog',
      title: 'Shop Our Natural Skincare Range',
      subtitle: 'Pure, plant-based essentials crafted for healthy, radiant skin.',
      bg_image: '',
      mobile_bg_image: '',
      banner_image: '/assets/banner_offer_top_leaves.png',
      mobile_banner_image: '/assets/banner_offer_top_leaves.png',
      collection_image: '/assets/shop_natural_skincare_collection_showcase.png',
      promo_banner: 'Free Express Shipping across India on orders above ₹499',
      points: [
        { id: 1, title: 'Safe & Secure Checkout', desc: 'UPI, Cards, NetBanking and Cash on Delivery', icon: '🔒' },
        { id: 2, title: 'Fast Dispatches', desc: 'Packed and shipped within 24 hours of order receipt', icon: '⚡' },
        { id: 3, title: 'Freshly Handcrafted', desc: 'Small batch formulation guarantees peak bioactivity', icon: '✨' }
      ]
    },
    why_earthglaze: {
      enabled: true,
      eyebrow: 'Why EarthGlaze',
      title: 'Why EarthGlaze?',
      subtitle: 'Every formulation is cold-processed in small batches with traceable Ayurvedic herbs and unrefined plant oils.',
      cta_label: 'Read Our Story',
      cta_link: '/about',
      points: [
        { id: 1, title: 'Natural Ingredients', desc: 'Pure cold-pressed oils and wild-harvested Ayurvedic herbs.', icon: '🌿' },
        { id: 2, title: 'No Harsh Chemicals', desc: 'Free from SLS, SLES, parabens, silicones, and synthetic dyes.', icon: '✨' },
        { id: 3, title: 'Gentle on All Skin Types', desc: 'Dermatologically balanced for daily hydration and barrier care.', icon: '💧' },
        { id: 4, title: 'Ethically Sourced', desc: 'Hand-poured in small batches supporting local organic farms.', icon: '🏺' }
      ]
    },
    promo_banner: {
      enabled: true,
      eyebrow: "Nature's Care Offer",
      title: "Nature's Care for Your Skin",
      subtitle: 'Explore our plant-powered soaps and lip care essentials.',
      cta_label: 'Shop the Collection',
      cta_link: '#products-grid',
      image: '/assets/shop_natural_skincare_collection_showcase.png',
      bg_image: ''
    }
  },
  contact: {
    hero: {
      eyebrow: 'Direct Assistance',
      title: 'Contact Us',
      subtitle: "Have a question about our products, orders or skincare? Get in touch with our team. We'd love to hear from you!",
      bg_image: '/assets/contact_hero_seamless_hd.png',
      image: '/assets/contact_hero_seamless_hd.png'
    },
    info: {
      phone: '+91 98765 43210',
      email: 'support@earthglaze.in',
      address: 'EarthGlaze Botanical Studio, Vidyanagar, Kasaragod, Kerala - 671123',
      timings: 'Mon – Sat: 9:00 AM – 6:00 PM (Sunday Closed)',
      whatsapp: '+91 98765 43210',
      map_location_label: 'EarthGlaze Botanical Studio, Kasaragod, Kerala',
      map_embed_url: 'https://www.google.com/maps?q=Kasaragod,Kerala,671123&output=embed',
      subjects: ['Order & Delivery Status', 'Product & Skincare Advice', 'Wholesale / Corporate Gifting', 'Returns & Replacements', 'General Enquiry'],
      faq_cta_label: 'Browse FAQs',
      faq_cta_link: '/#faq',
      points: [
        { id: 1, title: 'Direct Phone & WhatsApp', desc: '+91 98765 43210 — Instant order or product assistance', icon: '💬' },
        { id: 2, title: 'Email Assistance', desc: 'support@earthglaze.in — Response within 4 business hours', icon: '✉️' },
        { id: 3, title: 'Artisanal Studio', desc: 'Vidyanagar, Kasaragod, Kerala - 671123', icon: '📍' }
      ]
    }
  },
  faq: {
    hero: {
      eyebrow: 'Frequently Asked Questions',
      title: 'Everything You Need to Know',
      subtitle: 'Transparent answers to how our soaps are made, shipping times, and how to preserve your bars.',
      image: '/assets/about-img.png'
    },
    questions: {
      points: [
        { id: 1, title: 'Are EarthGlaze products suitable for sensitive skin?', desc: 'Yes, our Goat Milk Soap and Beetroot Balm are specifically formulated with hypoallergenic, gentle botanicals without synthetic fragrance.' },
        { id: 2, title: 'How long does one artisanal soap bar last?', desc: 'Because our soaps are cold-processed and cured for 4 weeks, one bar typically lasts 3 to 4 weeks with daily use when kept on a draining soap dish.' },
        { id: 3, title: 'Do you use palm oil or chemical hardeners?', desc: 'No. We do not use palm oil, animal tallow, or chemical hardeners. Our firmness comes naturally from coconut oil, shea butter, and extensive air-curing.' },
        { id: 4, title: 'How do I track my order after purchasing?', desc: 'You will receive an instant SMS and email with your tracking number, and you can also track your parcel in real-time on our Track Order page.' }
      ]
    }
  },
  blog: {
    landing: {
      eyebrow: 'Our Journal',
      title: 'Skincare Insights & Natural',
      title_highlight: 'Care Tips',
      subtitle: 'Expert advice, botanical ingredient insights and simple natural skincare routines from EarthGlaze.',
      cta_label: 'Explore Articles',
      hero_image: '/assets/blog_hero_manjistha_seamless.png',
      mobile_hero_image: '/assets/blog_hero_manjistha_mobile.png',
      featured_slug: 'benefits-of-manjistha-for-clearer-skin',
      newsletter_title: 'Stay in the Loop!',
      newsletter_subtitle: 'Get the latest skincare tips, new product updates and natural care insights.',
      posts_per_page: 6
    },
    detail: {
      eyebrow: 'Skincare Routine',
      title: 'A Natural Skincare Routine',
      title_highlight: 'with EarthGlanze Essentials',
      subtitle: 'A simple, natural routine using our Manjistha Soap, Goat Milk Soap and Beetroot Lip Balm for clean, nourished and healthy skin.',
      date: 'Jun 10, 2025',
      read_time: '5 min read',
      image: '/assets/blog_detail_trio_hero_hd.png',
      hero_alt: 'EarthGlanze Natural Skincare Essentials - Manjistha Soap, Goat Milk Soap and Beetroot Lip Balm stacked on textured sandstone pedestal',
      intro: "Healthy, radiant skin doesn't always need a complicated routine. With the right natural care, you can keep your skin clean, nourished and protected. Here's a simple daily routine using EarthGlanze's three natural essentials.",
      routine_heading: 'Your Everyday',
      routine_highlight: 'Natural Routine',
      points: [
        { id: 1, title: 'Cleanse', desc: 'Deeply cleanse and purify with Manjistha Soap.' },
        { id: 2, title: 'Nourish', desc: 'Keep your skin soft and hydrated with Goat Milk Soap.' },
        { id: 3, title: 'Protect', desc: 'Lock in moisture and keep your lips naturally healthy with Beetroot Lip Balm.' }
      ],
      promo_title: 'Shop Our',
      promo_highlight: 'Natural Essentials',
      promo_subtitle: "Explore EarthGlaze's natural skincare range, crafted for healthy, glowing skin.",
      promo_cta_label: 'Shop Now',
      promo_cta_link: '/shop',
      promo_image: '/assets/blog_detail_banner_trio_hd.png',
      tags: ['Natural Skincare', 'Daily Routine', 'EarthGlanze', 'Skin Care Tips']
    }
  },
  footer: {
    brand: {
      tagline: 'Nature-powered skincare for healthier, glowing skin.',
      logo: '/assets/earthglaze-logo-hd.png',
      copyright: '© 2026 EarthGlaze Natural Skincare. All rights reserved.'
    },
    contact: {
      phone: '+91 98765 43210',
      email: 'support@earthglaze.in',
      address: 'EarthGlaze Botanical Studio, Kasaragod, Kerala – 671123'
    },
    socials: {
      instagram: 'https://instagram.com',
      facebook: 'https://facebook.com',
      youtube: 'https://youtube.com',
      pinterest: 'https://pinterest.com'
    }
  },
  navbar: {
    announcement: {
      text: '🌿 Pure Botanical Rituals: Free Express Shipping across India on orders above ₹499!',
      link: '/shop',
      active: 'true'
    },
    brand: {
      logo: '/assets/earthglaze-logo-hd.png',
      brand_name: 'EarthGlaze'
    }
  },
  policies: {
    shipping: {
      title: 'Shipping & Return Policy',
      content: 'Orders are dispatched within 24–48 hours from our Kasaragod workshop. Free express shipping on prepaid orders above ₹499. Damaged or missing items are replaced or refunded within 7 days of delivery.'
    },
    privacy: {
      title: 'Privacy Policy',
      content: 'EarthGlaze respects your privacy. Customer contact and order details are used solely for order fulfilment and customer support and are never sold to third parties.'
    },
    terms: {
      title: 'Terms & Conditions',
      content: 'All EarthGlaze formulations are handcrafted in small batches using natural botanicals. Prices are inclusive of applicable taxes.'
    }
  },
  seo: {
    global: {
      site_title: 'EarthGlaze • Skincare That Feels Personal',
      meta_description: 'Pure, botanical and artisanal skincare crafted with natural herbs, cold-pressed oils and Ayurvedic wisdom.',
      og_image: '/assets/earthglaze-logo-hd.png',
      keywords: 'ayurvedic skincare, natural soap, manjistha soap, goat milk soap, beetroot lip balm, earthglaze'
    }
  },
  settings: {
    website: {
      whatsapp_number: '+91 98765 43210',
      whatsapp_enabled: true,
      whatsapp_message: 'Hi EarthGlaze! I would like to know more about your natural skincare products.',
      newsletter_enabled: true,
      maintenance_mode: false
    }
  },
  product: {
    routine: {
      enabled: true,
      title: 'Complete Your Natural Skincare Routine',
      related_product_ids: ['manjistha-soap', 'goat-milk-soap', 'neem-soap', 'beetroot-lip-balm'],
      custom_items: {}
    }
  }
};

/**
 * Storage Helpers
 */
export function getStoredContent() {
  if (typeof window === 'undefined') return DEFAULT_SITE_CONTENT;
  try {
    const val = localStorage.getItem('earthglaze_site_content');
    if (!val) {
      localStorage.setItem('earthglaze_site_content', JSON.stringify(DEFAULT_SITE_CONTENT));
      return DEFAULT_SITE_CONTENT;
    }
    const parsed = JSON.parse(val);
    
    // Deep merge with defaults so that all pages and sections are always guaranteed
    const merged = {};
    for (const pageKey of Object.keys(DEFAULT_SITE_CONTENT)) {
      merged[pageKey] = {};
      for (const secKey of Object.keys(DEFAULT_SITE_CONTENT[pageKey])) {
        merged[pageKey][secKey] = {
          ...DEFAULT_SITE_CONTENT[pageKey][secKey],
          ...(parsed?.[pageKey]?.[secKey] || {})
        };
      }
    }
    return merged;
  } catch (e) {
    return DEFAULT_SITE_CONTENT;
  }
}

export function saveStoredContent(updatedContent) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('earthglaze_site_content', JSON.stringify(updatedContent));
    window.dispatchEvent(new CustomEvent('earthglaze:content-updated', { detail: updatedContent }));
  } catch (e) {}
}

export function resetStoredContent() {
  if (typeof window === 'undefined') return DEFAULT_SITE_CONTENT;
  try {
    localStorage.setItem('earthglaze_site_content', JSON.stringify(DEFAULT_SITE_CONTENT));
    window.dispatchEvent(new CustomEvent('earthglaze:content-updated', { detail: DEFAULT_SITE_CONTENT }));
    return DEFAULT_SITE_CONTENT;
  } catch (e) {
    return DEFAULT_SITE_CONTENT;
  }
}
