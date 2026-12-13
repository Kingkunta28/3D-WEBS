(() => {
  'use strict';

  /* ================= catalog & bag ================= */
  const CATALOG = {
 "source": "./",
 "looks": [
  {
   "name": "Juniper, the Inventor",
   "description": "A raincoat full of pockets and ideas.",
   "image": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_150006_9e13490c-e8e3-4654-9e07-3c5392ca3215.png&w=1080&q=85",
   "products": [
    "juniper-the-inventor-1",
    "juniper-the-inventor-2",
    "juniper-the-inventor-3"
   ]
  },
  {
   "name": "Sir Bramble",
   "description": "Too tall for his armour, never too brave.",
   "image": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_150014_ae451c8a-4c06-425a-9a38-24626dbbb6c9.png&w=1080&q=85",
   "products": [
    "sir-bramble-1",
    "sir-bramble-2",
    "sir-bramble-3"
   ]
  },
  {
   "name": "Pip, the Baker",
   "description": "Bakes before dawn, saves the day by noon.",
   "image": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_150018_eb5c2f04-7125-4d30-ab6e-52aa1a63e335.png&w=1080&q=85",
   "products": [
    "pip-the-baker-1",
    "pip-the-baker-2",
    "pip-the-baker-3"
   ]
  },
  {
   "name": "Old Atlas",
   "description": "Has mapped every road but the way home.",
   "image": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_150022_5255f714-3669-4db5-891d-1052232492aa.png&w=1080&q=85",
   "products": [
    "old-atlas-1",
    "old-atlas-2",
    "old-atlas-3"
   ]
  },
  {
   "name": "Rue, the Skater",
   "description": "Fastest wheels in the cloud district.",
   "image": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_150029_4f268637-d794-45dd-b54c-5a125fffedbd.png&w=1080&q=85",
   "products": [
    "rue-the-skater-1",
    "rue-the-skater-2",
    "rue-the-skater-3"
   ]
  },
  {
   "name": "Bolt-9",
   "description": "A helper robot with a very big heart.",
   "image": "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_150035_9860e4bc-8dd0-4470-8284-4d5a070359d5.png&w=1080&q=85",
   "products": [
    "bolt-9-1",
    "bolt-9-2",
    "bolt-9-3"
   ]
  }
 ],
 "items": [
  {
   "id": "juniper-the-inventor-1",
   "name": "Brass Goggles",
   "type": "Signature item",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145637_21ab1df4-2c77-46c5-8bc9-44bffc0962d8.png&w=1200&q=85);background-size:300% 300%;background-position:0% 0%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000000,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000001,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-1-1"
  },
  {
   "id": "juniper-the-inventor-2",
   "name": "Spark Wrench",
   "type": "Gadget",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145637_21ab1df4-2c77-46c5-8bc9-44bffc0962d8.png&w=1200&q=85);background-size:300% 300%;background-position:50% 0%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000002,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000003,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-1-2"
  },
  {
   "id": "juniper-the-inventor-3",
   "name": "Pocket Fox",
   "type": "Sidekick",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145637_21ab1df4-2c77-46c5-8bc9-44bffc0962d8.png&w=1200&q=85);background-size:300% 300%;background-position:100% 0%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000004,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000005,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-1-3"
  },
  {
   "id": "sir-bramble-1",
   "name": "Thornguard Shield",
   "type": "Signature item",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145637_21ab1df4-2c77-46c5-8bc9-44bffc0962d8.png&w=1200&q=85);background-size:300% 300%;background-position:0% 50%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000006,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000007,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-2-1"
  },
  {
   "id": "sir-bramble-2",
   "name": "Bramble Sword",
   "type": "Gadget",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145637_21ab1df4-2c77-46c5-8bc9-44bffc0962d8.png&w=1200&q=85);background-size:300% 300%;background-position:50% 50%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000008,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000009,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-2-2"
  },
  {
   "id": "sir-bramble-3",
   "name": "Moss the Snail",
   "type": "Sidekick",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145637_21ab1df4-2c77-46c5-8bc9-44bffc0962d8.png&w=1200&q=85);background-size:300% 300%;background-position:100% 50%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000010,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000011,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-2-3"
  },
  {
   "id": "pip-the-baker-1",
   "name": "Golden Loaf",
   "type": "Signature item",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145637_21ab1df4-2c77-46c5-8bc9-44bffc0962d8.png&w=1200&q=85);background-size:300% 300%;background-position:0% 100%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000012,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000013,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-3-1"
  },
  {
   "id": "pip-the-baker-2",
   "name": "Whisk Wand",
   "type": "Gadget",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145637_21ab1df4-2c77-46c5-8bc9-44bffc0962d8.png&w=1200&q=85);background-size:300% 300%;background-position:50% 100%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000014,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000015,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-3-2"
  },
  {
   "id": "pip-the-baker-3",
   "name": "Crumb the Mouse",
   "type": "Sidekick",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145637_21ab1df4-2c77-46c5-8bc9-44bffc0962d8.png&w=1200&q=85);background-size:300% 300%;background-position:100% 100%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000016,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000017,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-3-3"
  },
  {
   "id": "old-atlas-1",
   "name": "Star Compass",
   "type": "Signature item",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145641_783014a6-a63a-4021-a058-4c2abe799531.png&w=1200&q=85);background-size:300% 300%;background-position:0% 0%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000018,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000019,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-4-1"
  },
  {
   "id": "old-atlas-2",
   "name": "Ink Quill",
   "type": "Gadget",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145641_783014a6-a63a-4021-a058-4c2abe799531.png&w=1200&q=85);background-size:300% 300%;background-position:50% 0%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000020,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000021,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-4-2"
  },
  {
   "id": "old-atlas-3",
   "name": "Hoot the Owl",
   "type": "Sidekick",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145641_783014a6-a63a-4021-a058-4c2abe799531.png&w=1200&q=85);background-size:300% 300%;background-position:100% 0%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000022,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000023,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-4-3"
  },
  {
   "id": "rue-the-skater-1",
   "name": "Cloud Deck",
   "type": "Signature item",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145641_783014a6-a63a-4021-a058-4c2abe799531.png&w=1200&q=85);background-size:300% 300%;background-position:0% 50%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000024,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000025,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-5-1"
  },
  {
   "id": "rue-the-skater-2",
   "name": "Neon Helmet",
   "type": "Gadget",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145641_783014a6-a63a-4021-a058-4c2abe799531.png&w=1200&q=85);background-size:300% 300%;background-position:50% 50%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000026,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000027,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-5-2"
  },
  {
   "id": "rue-the-skater-3",
   "name": "Zip the Pigeon",
   "type": "Sidekick",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145641_783014a6-a63a-4021-a058-4c2abe799531.png&w=1200&q=85);background-size:300% 300%;background-position:100% 50%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000028,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000029,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-5-3"
  },
  {
   "id": "bolt-9-1",
   "name": "Bolt Core",
   "type": "Signature item",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145641_783014a6-a63a-4021-a058-4c2abe799531.png&w=1200&q=85);background-size:300% 300%;background-position:0% 100%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000030,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000031,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-6-1"
  },
  {
   "id": "bolt-9-2",
   "name": "Gear Arm",
   "type": "Gadget",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145641_783014a6-a63a-4021-a058-4c2abe799531.png&w=1200&q=85);background-size:300% 300%;background-position:50% 100%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000032,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000033,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-6-2"
  },
  {
   "id": "bolt-9-3",
   "name": "Sprocket the Drone",
   "type": "Sidekick",
   "price": 4.99,
   "image": "",
   "bg": "background-image:url(https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_145641_783014a6-a63a-4021-a058-4c2abe799531.png&w=1200&q=85);background-size:300% 300%;background-position:100% 100%",
   "sizes": [
    "Digital",
    "Deluxe"
   ],
   "variants": [
    {
     "id": 7100001000034,
     "a": true,
     "o": [
      "Digital"
     ]
    },
    {
     "id": 7100001000035,
     "a": true,
     "o": [
      "Deluxe"
     ]
    }
   ],
   "url": "#look-6-3"
  }
 ]
};
  const STORE = 'character-bag-v1';
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const fetchCatalog = () => Promise.resolve({ ok: true, json: () => Promise.resolve(CATALOG) });

  let catalogP = null;
  function loadCatalog() {
    if (!catalogP) {
      catalogP = fetchCatalog()
        .then(r => { if (!r || !r.ok) throw 0; return r.json(); })
        .catch(() => { throw new Error('The product list could not load.'); })
        .then(validate);
      catalogP.catch(() => { catalogP = null; });
    }
    return catalogP;
  }
  function validVariant(v) {
    return v && Number.isSafeInteger(v.id) && typeof v.a === 'boolean' && Array.isArray(v.o) && v.o.every(s => typeof s === 'string');
  }
  function validate(c) {
    const ok = c && Array.isArray(c.items) && c.items.every(it => it && typeof it.id === 'string' && typeof it.name === 'string' &&
      Number.isFinite(it.price) && it.price >= 0 && Array.isArray(it.variants) && it.variants.every(validVariant));
    if (!ok) throw new Error('The product list is unavailable.');
    const map = new Map();
    c.items.forEach(item => item.variants.forEach(variant => map.set(variant.id, { item, variant })));
    return { data: c, map };
  }
  function readBag() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.filter(e => e && Number.isSafeInteger(e.id) && Number.isSafeInteger(e.quantity) && e.quantity >= 1 && e.quantity <= 20)
        .slice(0, 50).map(e => ({ id: e.id, quantity: e.quantity }));
    } catch (_) { return []; }
  }
  function saveBag(list) { try { localStorage.setItem(STORE, JSON.stringify(list)); } catch (_) {} }

  let toastT = 0;
  function toast(text) {
    const el = document.getElementById('bag-status');
    if (!el) return;
    const msg = document.createElement('span'); msg.textContent = text;
    el.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
    el.appendChild(msg);
    el.classList.remove('is-on'); void el.offsetWidth;
    el.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('is-on'), 2500);
  }

  const Bag = {
    async add(items) {
      const cat = await loadCatalog();
      for (const it of items) {
        const m = cat.map.get(it.id);
        if (!m || !m.variant.a) throw new Error('Please choose an available size.');
      }
      const list = readBag();
      for (const it of items) {
        const e = list.find(x => x.id === it.id);
        if (e) e.quantity = Math.min(20, e.quantity + 1);
        else if (list.length < 50) list.push({ id: it.id, quantity: 1 });
      }
      saveBag(list);
      await Bag.render();
      toast(items.length === 1 ? 'Piece saved to your bag' : 'Hero saved to your bag');
    },
    async render() {
      const list = readBag();
      const count = list.reduce((s, e) => s + e.quantity, 0);
      const bumped = Bag.lastCount != null && count > Bag.lastCount;
      Bag.lastCount = count;
      if (bumped) document.querySelectorAll('[data-cart-count]').forEach(el => { el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump'); });
      document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = String(count); el.classList.toggle('is-empty', count === 0); });
      const ob = document.getElementById('open-bag');
      if (ob) ob.setAttribute('aria-label', count ? `Open bag, ${count} ${count === 1 ? 'item' : 'items'}` : 'Open bag, empty');
      const box = document.getElementById('bag-items');
      const total = document.getElementById('bag-total');
      const exp = document.getElementById('export-bag');
      if (!box) return;
      let cat = null;
      try { cat = await loadCatalog(); } catch (err) {
        box.replaceChildren(note(err.message)); if (total) total.textContent = ''; if (exp) exp.disabled = true; return;
      }
      const rows = list.map(e => ({ e, m: cat.map.get(e.id) })).filter(r => r.m);
      if (!rows.length) {
        const empty = document.createElement('div'); empty.className = 'bag-empty';
        empty.innerHTML = '<svg width="40" height="44" viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M4 8h16l1 16H3L4 8zM8 8V6a4 4 0 0 1 8 0v2"/></svg>';
        const t1 = document.createElement('p'); t1.className = 'bag-empty-title'; t1.textContent = 'Your bag is empty';
        const t2 = note('Tap + beside a piece, pick an edition, and it will be saved here.');
        empty.append(t1, t2);
        box.replaceChildren(empty);
        if (total) total.textContent = '';
        if (exp) exp.disabled = true;
        return;
      }
      let sum = 0;
      box.replaceChildren(...rows.map(({ e, m }) => {
        const line = m.item.price * e.quantity; sum += line;
        const row = document.createElement('div'); row.className = 'bag-row';
        const cell = document.createElement('span'); cell.className = 'bag-cell';
        if (typeof m.item.bg === 'string') cell.setAttribute('style', m.item.bg);
        cell.setAttribute('role', 'img'); cell.setAttribute('aria-label', m.item.name);
        const info = document.createElement('div');
        const h = document.createElement('h3'); h.textContent = m.item.name;
        const p = document.createElement('p'); p.textContent = `Edition ${m.variant.o.join(' / ')} · Quantity ${e.quantity} · ${money.format(line)}`;
        info.append(h, p);
        const rm = document.createElement('button'); rm.type = 'button'; rm.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>'; rm.setAttribute('aria-label', `Remove ${m.item.name}`);
        rm.addEventListener('click', () => { saveBag(readBag().filter(x => x.id !== e.id)); Bag.render(); });
        row.append(cell, info, rm);
        return row;
      }));
      if (total) {
        const lab = document.createElement('span'); lab.textContent = 'Reference subtotal';
        const amt = document.createElement('strong'); amt.textContent = money.format(sum);
        total.replaceChildren(lab, amt);
      }
      if (exp) exp.disabled = false;
    },
    async exportList() {
      const list = readBag();
      if (!list.length) return;
      const cat = await loadCatalog();
      const lines = list.map(e => {
        const m = cat.map.get(e.id); if (!m) return null;
        let url = m.item.url || '';
        try { url = new URL(url, location.href).href; } catch (_) {}
        return `${m.item.name} · Size ${m.variant.o.join(' / ')} · Quantity ${e.quantity}\n${url}`;
      }).filter(Boolean);
      const text = ['PAPERLARK STUDIO — SHORTLIST', 'Reference prices; no order or payment has been placed.', '', ...lines].join('\n\n');
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = href; a.download = 'paperlark-studio-shortlist.txt';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    }
  };
  function note(text) { const p = document.createElement('p'); p.className = 'bag-note'; p.textContent = text; return p; }

  function initBagUI() {
    const dlg = document.getElementById('bag-dialog');
    const open = document.getElementById('open-bag');
    if (open && dlg) open.addEventListener('click', async () => {
      await Bag.render();
      if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    });
    const close = document.getElementById('close-bag');
    if (close && dlg) close.addEventListener('click', () => dlg.close());
    if (dlg) dlg.addEventListener('click', e => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
    const exp = document.getElementById('export-bag');
    if (exp) exp.addEventListener('click', () => Bag.exportList());
    Bag.render();
  }

  /* ================= runway section ================= */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mod = (v, n) => ((v % n) + n) % n;
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)');
  const FINE = window.matchMedia('(hover: hover) and (pointer: fine)');
  const PHONE = window.matchMedia('(max-width: 749px)');
  const FEELS = { balanced: { K: 95, lag: 0.04 }, snappy: { K: 160, lag: 0.03 }, relaxed: { K: 60, lag: 0.06 } };
  const SHEET_VARS = ['--rw-panel', '--rw-text', '--rw-muted', '--rw-line', '--rw-accent', '--rw-on-accent', '--rw-btn-bg', '--rw-btn-fg', '--rw-btn-radius', '--rw-pill-radius', '--rw-bar-r', '--rw-thumb-radius', '--rw-pt-size', '--rw-price', '--rw-opt', '--rw-ease', '--rw-ease-sheet', '--rw-ease-spring', '--rw-card'];

  class RunwaySection extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      this.setup();
    }
    disconnectedCallback() {
      if (!this._ready) return;
      this._ready = false;
      this.teardown();
    }

    setup() {
      const d = this.dataset;
      this.reduced = RM.matches;
      const feel = FEELS[d.feel] || FEELS.balanced;
      this.K = feel.K; this.C = 2 * Math.sqrt(this.K); this.lag = feel.lag;
      this.blurOn = d.blur === 'true';
      this.dstyle = d.style || 'ring';
      this.mstyle = d.mstyle || 'classic';
      this.speed = +d.speed || 5000;

      this.stage = this.querySelector('[data-rw-stage]');
      this.actors = this.querySelector('[data-rw-actors]');
      this.heroes = [...this.querySelectorAll('[data-rw-hero]')];
      this.panels = [...this.querySelectorAll('[data-rw-panel]')];
      this.ticks = [...this.querySelectorAll('[data-rw-tick]')];
      this.live = this.querySelector('[data-rw-live]');
      this.pieces = this.querySelector('[data-rw-pieces]');
      this.autoBtn = this.querySelector('[data-rw-auto]');
      this.lb = this.querySelector('[data-rw-lb]');
      this.lbStage = this.querySelector('[data-rw-lb-stage]');
      this.lbKicker = this.querySelector('[data-rw-lb-kicker]');
      this.lbName = this.querySelector('[data-rw-lb-name]');
      this.cursor = this.querySelector('[data-rw-cursor]');
      this.panelEl = this.querySelector('.rw__panel');
      this.panelName = this.querySelector('[data-rw-panel-name]');
      this.viewBtn = this.querySelector('[data-rw-view]');
      this.viewCount = this.querySelector('[data-rw-count]');
      this.n = this.heroes.length;
      if (!this.n || !this.stage) return;

      // bodies: originals + clones up to N = n * ceil(8 / n)
      const originals = [...this.actors.querySelectorAll('[data-rw-model]')];
      this.N = this.n * Math.ceil(8 / this.n);
      for (let a = originals.length; a < this.N; a++) {
        const c = originals[a % this.n].cloneNode(true);
        c.setAttribute('data-rw-clone', '');
        c.dataset.index = String(a);
        c.querySelectorAll('img').forEach(img => { img.loading = 'lazy'; img.classList.remove('is-decoded'); });
        this.actors.appendChild(c);
      }
      this.bodies = [...this.actors.querySelectorAll('[data-rw-model]')].map((el, a) => ({
        el, a, look: a % this.n, hit: el.querySelector('.rw__hit'), w: 0, x: 0, g: 0, vel: 0, goal: 0, trip: false, from: 0, lastBlur: -1
      }));
      this.querySelectorAll('img[data-model-image]').forEach(decodeImg);

      // state
      this.index = 0;
      this.start = this.reduced ? 0 : 1.15;
      this.target = 0; this.cur = -this.start; this.vel = 0;
      this.bodies.forEach(b => { b.goal = mod(b.a - this.target, this.N); b.x = b.g = b.goal + this.start; });
      this.still = null; this.visible = false; this.playing = false; this.engaged = false;
      this.panelHover = false; this.zoomed = false; this.dragging = false; this.ptr = null;
      this.raf = 0; this.last = 0; this.timer = 0; this.wacc = 0; this.wheelLock = false; this.suppressUntil = 0;
      this.mobile = null; this.vh = null; this.vw = null;

      this.classList.add('rw--js');
      if (window.SiteEditor && window.SiteEditor.designMode) this.classList.add('rw--design');

      this.initPickers();
      this.bind();
      this.measure();
      this.setStill(false);
      this.setIndex(0, true);
      this.renderAll();
      this.heroes.forEach(h => this.probe(h));

      // reveal + visibility
      if (this.reduced) this.classList.add('is-revealed');
      else {
        this.revealIO = new IntersectionObserver(es => {
          if (!es.some(e => e.isIntersecting)) return;
          this.revealIO.disconnect();
          requestAnimationFrame(() => requestAnimationFrame(() => this.classList.add('is-revealed')));
        }, { threshold: 0, rootMargin: '0px 0px -22% 0px' });
        this.revealIO.observe(this);
      }
      this.visIO = new IntersectionObserver(es => {
        this.visible = es[es.length - 1].isIntersecting;
        if (this.visible) this.kick();
      }, { threshold: 0 });
      this.visIO.observe(this);

      if (d.autoplay === 'true' && !this.reduced && !this.classList.contains('rw--design')) this.play(true);
    }

    /* ---------- events ---------- */
    bind() {
      this.onClick = this.onClick.bind(this);
      this.onChange = this.onChange.bind(this);
      this.onKey = this.onKey.bind(this);
      this.onDown = this.onDown.bind(this);
      this.onMove = this.onMove.bind(this);
      this.onUp = this.onUp.bind(this);
      this.tick = this.tick.bind(this);
      this.onTimer = this.onTimer.bind(this);
      this.onResize = () => { clearTimeout(this.resizeT); this.resizeT = setTimeout(() => this.measure(), 120); };
      this.onVis = () => { if (!document.hidden) { this.kick(); this.restartBar(); } };
      this.onSuppress = e => { if (performance.now() < this.suppressUntil) { e.preventDefault(); e.stopPropagation(); } };

      this.addEventListener('click', this.onSuppress, true);
      this.addEventListener('click', this.onClick);
      this.addEventListener('change', this.onChange);
      this.addEventListener('keydown', this.onKey);
      this.stage.addEventListener('pointerdown', this.onDown);
      this.stage.addEventListener('pointermove', this.onMove);
      this.stage.addEventListener('pointerup', this.onUp);
      this.stage.addEventListener('pointercancel', this.onUp);
      this.stage.addEventListener('wheel', e => this.onWheel(e), { passive: false });
      this.stage.addEventListener('dragstart', e => e.preventDefault());
      window.addEventListener('resize', this.onResize);
      document.addEventListener('visibilitychange', this.onVis);
      if ('ResizeObserver' in window) {
        this.ro = new ResizeObserver(() => { cancelAnimationFrame(this.roRaf); this.roRaf = requestAnimationFrame(() => this.measure()); });
        this.ro.observe(this.stage);
      }

      // panel: engage, hover hold, hot linking
      if (this.panelEl) {
        this.panelEl.addEventListener('click', e => { if (e.target.closest('button, a, input, select, label')) this.engage(); });
        this.panelEl.addEventListener('change', () => this.engage());
        this.panelEl.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { this.panelHover = true; this.holdChanged(); } });
        this.panelEl.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && this.panelHover) { this.panelHover = false; this.holdChanged(); } });
        this.panelEl.addEventListener('pointerover', e => {
          if (e.pointerType !== 'mouse') return;
          const card = e.target.closest('[data-rw-card]');
          if (card && !card.classList.contains('is-hot')) this.hot(+card.dataset.rwCard, false);
        });
        this.panelEl.addEventListener('pointerout', e => {
          if (e.pointerType !== 'mouse') return;
          const card = e.target.closest('[data-rw-card]');
          if (card && !(e.relatedTarget && card.contains(e.relatedTarget))) this.clearHot();
        });
      }

      // autoplay holds while the shopper is looking (stage hover) or navigating by keyboard (focus inside the carousel)
      this.stage.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { this.stageHover = true; this.holdChanged(); } });
      this.stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && this.stageHover) { this.stageHover = false; this.holdChanged(); } });
      this.addEventListener('focusin', e => { const t = e.target; this.focusHold = !!(t && t.matches && t.matches(':focus-visible') && !t.closest('[data-rw-auto]') && !t.closest('.rw__panel')); this.holdChanged(); });
      this.addEventListener('focusout', e => { if (!this.contains(e.relatedTarget)) { this.focusHold = false; this.holdChanged(); } });

      // custom cursor
      if (this.cursor) {
        if (FINE.matches) this.initCursor();
        else { this.cursor.remove(); this.cursor = null; }
      }
    }

    teardown() {
      cancelAnimationFrame(this.raf); cancelAnimationFrame(this.cRaf); cancelAnimationFrame(this.roRaf);
      clearTimeout(this.timer); clearTimeout(this.resizeT); clearTimeout(this.zoomT);
      this.raf = 0;
      if (this.revealIO) this.revealIO.disconnect();
      if (this.visIO) this.visIO.disconnect();
      if (this.ro) this.ro.disconnect();
      window.removeEventListener('resize', this.onResize);
      document.removeEventListener('visibilitychange', this.onVis);
      if (this.sheetP) this.dock(this.sheetP);
      if (this.host) { this.host.remove(); this.host = null; }
    }

    /* ---------- measure ---------- */
    headerH() {
      let h = 0;
      document.querySelectorAll('.site-header-group, #site-header, #announcement-bar').forEach(el => {
        if (el.contains(this)) return;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return;
        h += el.getBoundingClientRect().height;
      });
      return h;
    }

    measure() {
      if (!this.stage) return;
      const mobile = PHONE.matches;
      const changed = mobile !== this.mobile;
      this.mobile = mobile;
      this.mode = mobile ? this.mstyle : this.dstyle;
      if (this.mode !== 'ring') this.mode = 'classic';

      let frameH;
      if (!mobile) {
        frameH = this.dataset.fit === 'true' ? Math.max(380, innerHeight - this.headerH()) : innerHeight * (+this.dataset.heightVh || 100) / 100;
      } else {
        if (this.vw !== innerWidth || this.vh == null || Math.abs(innerHeight - this.vh) >= 160) this.vh = innerHeight;
        const pct = this.dataset.mheightMode === 'custom' ? clamp(+this.dataset.mheightVh || 100, 50, 120) : 100;
        frameH = this.vh * pct / 100;
      }
      this.vw = innerWidth;
      this.style.setProperty('--rw-frame-h', Math.round(frameH) + 'px');

      const r = this.stage.getBoundingClientRect();
      this.W = r.width || 1; this.H = r.height || 1;
      const ring = this.mode === 'ring';
      this.fs = ring ? 1.08 : 1;
      this.style.setProperty('--rw-fs', String(this.fs));
      const modelH = ring
        ? Math.max(200, Math.round((this.H - 34 - 18) / 1.08))
        : Math.max(200, Math.round(this.H - (mobile ? 24 : 36) - 18));
      this.stage.style.setProperty('--rw-model-h', modelH + 'px');

      this.P = mobile
        ? { ax: .3, ay: 22, sx: .32, sy: 22, sr: .76, ex: .55, d: 4 }
        : { ax: .4, ay: 36, sx: .125, sy: 58, sr: .76, ex: .38, d: 5 };
      let hx, hy;
      if (ring) { hx = .5 * this.W; hy = 34; this.unit = Math.max(mobile ? 90 : 120, .3 * this.W); }
      else { hx = this.P.ax * this.W; hy = this.P.ay; this.unit = Math.max(mobile ? 90 : 120, this.W * this.P.sx * 1.6); }
      this.stage.style.setProperty('--rw-hx', hx.toFixed(1) + 'px');
      this.stage.style.setProperty('--rw-hy', hy + 'px');
      this.style.setProperty('--rw-ax', (hx / this.W * 100).toFixed(2) + '%');
      this.bodies.forEach(b => { b.w = b.el.offsetWidth; });

      if (changed && this.still !== null) {
        // mode switch: settle classic bodies at their goals, re-dock any open sheet when leaving phone
        this.bodies.forEach(b => { b.goal = mod(b.a - this.target, this.N); b.x = b.g = b.goal; b.vel = 0; b.trip = false; });
        this.cur = this.target; this.vel = 0;
        if (!mobile) this.dockAll();
        this.updateBodyA11y();
      }
      if (this.zoomed) this.sizeZoom();
      this.renderAll();
      this.kick();
    }

    /* ---------- render ---------- */
    put(b, x, bottom, scale, op, blur, z) {
      const hw = b.w * scale / 2;
      if (x + hw < -4 || x - hw > this.W + 4) op = 0;
      const s = b.el.style;
      s.transform = `translate3d(${x.toFixed(2)}px,${(-bottom).toFixed(2)}px,0) translateX(-50%) scale(${scale.toFixed(4)})`;
      s.opacity = op.toFixed(3);
      s.zIndex = String(z);
      s.visibility = op < .01 ? 'hidden' : '';
      s.pointerEvents = op < .5 ? 'none' : '';
      const br = this.blurOn ? Math.round(blur * 10) / 10 : 0;
      if (br !== b.lastBlur) { b.lastBlur = br; s.filter = br > .05 ? `blur(${br}px)` : ''; }
    }

    renderAll() {
      if (!this.bodies || !this.W) return;
      if (this.mode === 'ring') this.renderRing(); else this.renderClassic();
    }

    renderRing() {
      const { W, H, fs } = this;
      const TAU = Math.PI * 2;
      const cx = .5 * W, R = (this.mobile ? .72 : .62) * W, P = (this.mobile ? 1.9 : 1.65) * W;
      const floor = H - 34, horizon = .36 * H, step = TAU / this.N;
      for (const b of this.bodies) {
        let phi = ((b.a - this.cur) * step) % TAU;
        if (phi > Math.PI) phi -= TAU;
        if (phi <= -Math.PI) phi += TAU;
        const z = R * (1 - Math.cos(phi));
        const persp = P / (P + z);
        const sl = Math.abs(phi) / step;
        const scale = persp * (1 + (fs - 1) * clamp(1 - sl, 0, 1));
        const x = cx + R * Math.sin(phi) * persp;
        const feet = horizon + (floor - horizon) * persp;
        const blur = sl <= 1 ? 1.8 * sl : Math.min(1.8 + (sl - 1) * 2, 6.5);
        let op = clamp((Math.cos(phi) + .55) / .3, 0, 1);
        if (this.still && sl < .02) op = 0;
        this.put(b, x, H - feet, scale, op, blur, Math.round(scale * 1000));
      }
    }

    renderClassic() {
      const { W, P } = this;
      for (const b of this.bodies) {
        let e = -1, k = b.x;
        if (b.trip) {
          const span = b.goal - b.from;
          const u = clamp(Math.abs(b.x - b.from) / (Math.abs(span) || 1), 0, 1);
          if (span > 0) { if (u < .5) e = 2 * u * 1.4; else k = b.goal + 2 * (1 - u); }
          else { if (u < .5) k = b.from + 2 * u; else e = 2 * (1 - u) * 1.4; }
        } else if (k < 0) e = Math.min(-k, 1.4);

        if (e >= 0) {
          this.put(b, W * (P.ax - P.ex * e), P.ay - 22 * e, 1 + .14 * e, Math.max(0, 1 - 1.05 * e), 4 * Math.min(e, 1), 1100);
        } else {
          let op = k <= P.d - 1 ? 1 - .13 * k : Math.max(0, .61 * (P.d - k));
          if (this.still && Math.abs(k) < .02) op = 0;
          this.put(b, W * (P.ax + P.sx * k), P.ay + P.sy * k, Math.pow(P.sr, k), op, Math.min(.9 * Math.max(k, 0), 3.2), 1000 - Math.round(10 * k));
        }
      }
    }

    /* ---------- physics loop ---------- */
    kick() {
      if (this.raf || !this.visible || document.hidden || !this._ready) return;
      this.last = 0;
      this.raf = requestAnimationFrame(this.tick);
    }

    tick(t) {
      this.raf = 0;
      const dt = this.last ? Math.min(.034, (t - this.last) / 1000) : 1 / 60;
      this.last = t;
      const moving = this.mode === 'ring' ? this.stepRing(dt) : this.stepClassic(dt);
      const active = moving || this.dragging;
      this.setStill(!active);
      this.renderAll();
      if (active && this.visible && !document.hidden) this.raf = requestAnimationFrame(this.tick);
      else this.last = 0;
    }

    stepRing(dt) {
      if (this.reduced) { this.cur = this.target; this.vel = 0; return false; }
      const h = dt / 3;
      for (let i = 0; i < 3; i++) {
        const acc = -this.K * (this.cur - this.target) - this.C * this.vel;
        this.vel += acc * h; this.cur += this.vel * h;
      }
      if (Math.abs(this.cur - this.target) <= .0005 && Math.abs(this.vel) <= .0005) { this.cur = this.target; this.vel = 0; return false; }
      return true;
    }

    stepClassic(dt) {
      let moving = false;
      const N = this.N, h = dt / 3;
      for (const b of this.bodies) {
        const goal = mod(b.a - this.target, N);
        if (Math.abs(goal - b.goal) > N / 2) { b.trip = true; b.from = b.x; }
        b.goal = goal;
        if (this.reduced) { b.x = b.g = goal; b.vel = 0; b.trip = false; continue; }
        const tau = this.dragging ? .016 : b.trip ? .1 : .03 + this.lag * Math.min(goal, 4);
        b.g += (goal - b.g) * (1 - Math.exp(-dt / tau));
        for (let i = 0; i < 3; i++) {
          const acc = -this.K * (b.x - b.g) - this.C * b.vel;
          b.vel += acc * h; b.x += b.vel * h;
        }
        if (b.trip && Math.abs(b.x - goal) < .02) b.trip = false;
        if (Math.abs(b.x - goal) <= .0006 && Math.abs(b.vel) <= .0006 && Math.abs(b.g - goal) <= .0006) { b.x = b.g = goal; b.vel = 0; b.trip = false; }
        else moving = true;
      }
      return moving;
    }

    setStill(v) {
      if (this.still === v) return;
      this.still = v;
      this.classList.toggle('rw--still', v);
    }

    /* ---------- index ---------- */
    rank(a) {
      const T = Math.round(this.target);
      let k = mod(a - T, this.N);
      if (this.mode === 'ring' && k > this.N / 2) k -= this.N;
      return k;
    }

    updateBodyA11y() {
      const limit = this.mode === 'ring' ? 2 : 3;
      for (const b of this.bodies) {
        const k = this.rank(b.a);
        const on = k !== 0 && Math.abs(k) <= limit;
        if (b.hit) b.hit.tabIndex = on ? 0 : -1;
        if (on) b.el.removeAttribute('aria-hidden'); else b.el.setAttribute('aria-hidden', 'true');
      }
    }

    setIndex(i, silent) {
      const prev = this.index;
      this.index = i;
      this.kick();
      this.updateBodyA11y();
      if (i !== prev || silent) {
        if (!silent) { this.closeZoom(); if (this.mobile) this.closeSheets(); }
        this.style.setProperty('--rw-progress', ((i + 1) / this.n).toFixed(3));
        this.heroes.forEach((h, j) => {
          const on = j === i;
          h.classList.toggle('is-on', on);
          h.classList.toggle('was', !silent && j === prev && !on);
          h.setAttribute('aria-hidden', on ? 'false' : 'true');
          const z = h.querySelector('[data-rw-zoom]'); if (z) z.tabIndex = on ? 0 : -1;
        });
        if (!silent) {
          this.sweep();
          if (this.live) this.live.textContent = `${this.lb ? this.lb.dataset.word || 'Hero' : 'Hero'} ${i + 1}: ${this.heroes[i].dataset.name}`;
        }
        this.ticks.forEach((t, j) => {
          t.setAttribute('aria-current', j === i ? 'true' : 'false');
          t.classList.toggle('is-past', j < i);
        });
        this.panels.forEach((p, j) => { p.hidden = j !== i; });
        const name = this.heroes[i].dataset.name || '';
        const pad = v => String(v).padStart(2, '0');
        if (this.panelName) {
          this.panelName.textContent = name;
          if (!silent) { this.panelName.classList.remove('is-swap'); void this.panelName.offsetWidth; this.panelName.classList.add('is-swap'); }
        }
        if (this.viewBtn) this.viewBtn.setAttribute('aria-label', `View hero: ${name}`);
        if (this.viewCount) this.viewCount.textContent = `${pad(i + 1)} / ${pad(this.n)}`;
        if (!silent) {
          this.panels.forEach(p => p.classList.remove('is-in'));
          const p = this.panels[i];
          if (p) { void p.offsetWidth; p.classList.add('is-in'); }
        }
        if (this.pieces) {
          const tpl = this.panels[i] && this.panels[i].querySelector('template[data-rw-pieces-text]');
          this.pieces.textContent = tpl ? tpl.content.textContent.trim() || tpl.innerHTML.trim() : '';
          if (!silent) { this.pieces.classList.remove('is-swap'); void this.pieces.offsetWidth; this.pieces.classList.add('is-swap'); }
        }
        this.clearHot();
      }
      this.restartBar();
    }

    moveTo(T) {
      this.target = T;
      this.setStill(false);
      this.setIndex(mod(T, this.n));
      this.kick();
    }
    next() { this.moveTo(Math.round(this.target) + 1); }
    prev() { this.moveTo(Math.round(this.target) - 1); }
    go(i) {
      let d = mod(i - this.index, this.n);
      if (d > this.n / 2) d -= this.n;
      this.moveTo(Math.round(this.target) + d);
    }

    sweep() {
      if (this.reduced) return;
      this.stage.classList.remove('is-sweep');
      void this.stage.offsetWidth;
      this.stage.classList.add('is-sweep');
    }

    /* ---------- autoplay ---------- */
    play(on) {
      this.playing = !!on;
      this.classList.toggle('is-playing', this.playing);
      if (this.autoBtn) this.autoBtn.setAttribute('aria-pressed', this.playing ? 'true' : 'false');
      this.restartBar();
    }
    restartBar() {
      clearTimeout(this.timer);
      this.ticks.forEach(t => t.classList.remove('is-run'));
      if (!this.playing) return;
      void this.offsetWidth;
      const t = this.ticks[this.index];
      if (t) t.classList.add('is-run');
      this.timer = setTimeout(this.onTimer, this.speed);
    }
    onTimer() {
      if (this.playing && this.visible && !this.dragging && !document.hidden && !this.panelHover && !this.stageHover && !this.focusHold && !this.zoomed && !this.engaged) this.next();
      else this.restartBar();
    }
    holdChanged() {
      const held = !!(this.panelHover || this.stageHover || this.focusHold);
      if (held === this.held) return;
      this.held = held;
      this.classList.toggle('is-held', held);
      if (!held) this.restartBar();
    }
    engage() {
      this.engaged = true;
      if (this.playing) this.play(false);
    }

    /* ---------- pointer ---------- */
    onDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (this.zoomed) return;
      this.ptr = { id: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, t: this.target, dx: 0, drag: false, samples: [{ x: e.clientX, time: e.timeStamp }] };
    }
    onMove(e) {
      const p = this.ptr;
      if (!p || e.pointerId !== p.id) return;
      if (p.type === 'mouse' && !(e.buttons & 1)) { this.onUp(e); return; }
      const dx = e.clientX - p.x0, dy = e.clientY - p.y0;
      if (!p.drag) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > 1.2 * Math.abs(dy)) {
          p.drag = true;
          this.dragging = true;
          this.classList.add('is-dragging');
          this.stage.classList.remove('is-view-hover');
          if (this.cursor) this.cursor.classList.remove('is-view', 'is-link');
          try { this.stage.setPointerCapture(p.id); } catch (_) {}
          this.setStill(false);
        } else if (Math.abs(dy) > 10) { this.ptr = null; return; }
        else return;
      }
      p.samples.push({ x: e.clientX, time: e.timeStamp });
      if (p.samples.length > 6) p.samples.shift();
      p.dx = dx;
      this.target = p.t - dx / this.unit;
      this.kick();
    }
    onUp(e) {
      const p = this.ptr;
      if (!p || e.pointerId !== p.id) return;
      this.ptr = null;
      if (!p.drag) return;
      this.dragging = false;
      this.classList.remove('is-dragging');
      try { this.stage.releasePointerCapture(p.id); } catch (_) {}
      this.suppressUntil = performance.now() + 60;
      const s = p.samples, f = s[0], l = s[s.length - 1];
      const vx = l.time > f.time ? (l.x - f.x) / (l.time - f.time) : 0;
      const dx = p.dx;
      const sign = -1, from = Math.round(p.t);
      if (this.mobile) {
        if (Math.abs(dx) > 30 || Math.abs(vx) > .3) this.moveTo(from + sign * (dx > 0 ? 1 : -1));
        else this.moveTo(from);
      } else {
        let i = Math.round(this.target + sign * vx * 160 / this.unit);
        if (i === from && Math.abs(vx) > .3) i = from + sign * Math.sign(vx);
        i = clamp(i, from - 2, from + 2);
        this.moveTo(i);
      }
    }
    onWheel(e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (this.wheelLock || this.zoomed) return;
      this.wacc += e.deltaX;
      if (Math.abs(this.wacc) > 45) {
        if (this.wacc > 0) this.next(); else this.prev();
        this.wacc = 0;
        this.wheelLock = true;
        setTimeout(() => { this.wheelLock = false; this.wacc = 0; }, 520);
      }
    }

    onKey(e) {
      if (e.key === 'Escape') {
        if (this.sheetP) { const p = this.sheetP; this.closePicker(p, true); e.preventDefault(); return; }
        if (this.zoomed) { this.closeZoom(); e.preventDefault(); }
        return;
      }
      if (e.target === this.stage && !this.zoomed) {
        if (e.key === 'ArrowRight') { e.preventDefault(); this.next(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); this.prev(); }
      }
    }

    /* ---------- click router ---------- */
    onClick(e) {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const q = s => t.closest(s);
      let el;
      if ((el = q('[data-rw-pick-close]'))) {
        const p = el.closest('[data-rw-picker]') || this.sheetP;
        if (p) this.closePicker(p, true);
        return;
      }
      if (q('[data-rw-zoom-close]')) { this.closeZoom(); return; }
      if (this.zoomed && (t === this.lb || t === this.lbStage)) { this.closeZoom(); return; }
      if (q('[data-rw-zoom]')) { this.openZoom(); return; }
      if (q('[data-rw-next]')) { this.next(); return; }
      if (q('[data-rw-prev]')) { this.prev(); return; }
      if ((el = q('[data-rw-tick]'))) { this.go(+el.dataset.rwTick); return; }
      if (q('[data-rw-auto]')) {
        if (!this.playing) this.engaged = false;
        this.play(!this.playing);
        return;
      }
      if ((el = q('[data-rw-pin]'))) { this.engage(); this.hot(+el.dataset.rwPin, true); return; }
      if ((el = q('[data-rw-go]'))) {
        const body = el.closest('[data-rw-model]');
        const k = body ? this.rank(+body.dataset.index) : 0;
        if (k !== 0 && Math.abs(k) < 6) this.moveTo(Math.round(this.target) + k);
        else this.openZoom();
        return;
      }
      if ((el = q('[data-rw-confirm]'))) { this.confirm(el); return; }
      if ((el = q('[data-rw-add]'))) { this.onPlus(el); return; }
      if ((el = q('[data-rw-all]'))) { this.addAll(el); return; }
    }

    /* ---------- cursor ---------- */
    initCursor() {
      this.classList.add('rw--cursor');
      const c = this.cursor;
      this.cx = 0; this.cy = 0; this.ctx = 0; this.cty = 0; this.cOn = false; this.cRaf = 0;
      const apply = () => { c.style.transform = `translate3d(${this.cx.toFixed(1)}px,${this.cy.toFixed(1)}px,0)`; };
      const loop = () => {
        this.cRaf = 0;
        const k = this.reduced ? 1 : .18;
        this.cx += (this.ctx - this.cx) * k; this.cy += (this.cty - this.cy) * k;
        if (Math.hypot(this.ctx - this.cx, this.cty - this.cy) < .2) { this.cx = this.ctx; this.cy = this.cty; apply(); return; }
        apply();
        this.cRaf = requestAnimationFrame(loop);
      };
      this.stage.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const r = this.stage.getBoundingClientRect();
        this.ctx = e.clientX - r.left; this.cty = e.clientY - r.top;
        if (!this.cOn) { this.cOn = true; this.cx = this.ctx; this.cy = this.cty; apply(); c.classList.add('is-on'); }
        const tg = e.target instanceof Element ? e.target : null;
        c.classList.toggle('is-view', !this.dragging && !!(tg && tg.closest('.rw__zoom')));
        c.classList.toggle('is-link', !this.dragging && !!(tg && tg.closest('.rw__pin, .rw__hit')));
        if (!this.cRaf) this.cRaf = requestAnimationFrame(loop);
      });
      this.stage.addEventListener('pointerleave', () => {
        this.cOn = false;
        c.classList.remove('is-on', 'is-link', 'is-view');
      });
    }

    /* ---------- hot linking ---------- */
    clearHot() {
      this.querySelectorAll('.is-hot').forEach(el => el.classList.remove('is-hot'));
    }
    hot(n, scroll) {
      this.clearHot();
      const scope = this.zoomed ? this.lbStage : this.heroes[this.index];
      const pin = scope && scope.querySelector(`[data-rw-pin="${n}"]`);
      if (pin) pin.classList.add('is-hot');
      const panel = this.panels[this.index];
      const card = panel && panel.querySelector(`[data-rw-card="${n}"]`);
      if (card) { card.classList.add('is-hot'); if (scroll) this.reveal(card); }
    }
    reveal(card) {
      const behavior = this.reduced ? 'auto' : 'smooth';
      const list = card.closest('.rw__items');
      if (!list) return;
      const lr = list.getBoundingClientRect(), cr = card.getBoundingClientRect();
      if (list.scrollWidth > list.clientWidth + 1) {
        list.scrollTo({ left: list.scrollLeft + cr.left - lr.left - 20, behavior });
      } else if (list.scrollHeight > list.clientHeight + 1) {
        list.scrollTo({ top: list.scrollTop + cr.top - lr.top - 12, behavior });
      } else if (cr.top < 0 || cr.bottom > innerHeight - 140) {
        window.scrollBy({ top: cr.top - .3 * innerHeight, behavior });
      }
    }

    /* ---------- popup ---------- */
    openZoom() {
      if (this.zoomed || !this.lb) return;
      this.engage();
      this.clearHot();
      const hero = this.heroes[this.index];
      const figA = hero.querySelector('.rw__figure');
      const wrap = document.createElement('div');
      wrap.className = 'rw__lb-model';
      const sh = hero.querySelector('.rw__shadow');
      if (sh) wrap.appendChild(sh.cloneNode(true));
      wrap.appendChild(figA.cloneNode(true));
      wrap.querySelectorAll('[data-rw-zoom]').forEach(z => z.remove());
      wrap.querySelectorAll('.rw__pin').forEach(p => { p.tabIndex = 0; });
      wrap.querySelectorAll('img').forEach(img => { img.loading = 'eager'; img.classList.add('is-decoded'); });
      const foot = hero.style.getPropertyValue('--rw-foot');
      if (foot) wrap.style.setProperty('--rw-foot', foot);
      clearTimeout(this.zoomT);
      this.lbStage.replaceChildren(wrap);
      if (this.lbKicker) this.lbKicker.textContent = `${this.lb.dataset.word || 'Hero'} ${String(this.index + 1).padStart(2, '0')}`;
      if (this.lbName) this.lbName.textContent = hero.dataset.name || '';
      this.zoomed = true;
      this.setInert(true);
      this.classList.add('rw--zoom');
      this.lb.setAttribute('aria-hidden', 'false');
      this.sizeZoom();
      this.zoomAt = '';
      if (!this.reduced) {
        const a = figA.getBoundingClientRect();
        const b = wrap.querySelector('.rw__figure').getBoundingClientRect();
        if (a.height && b.height) {
          this.zoomAt = `translate3d(${(a.left - b.left).toFixed(1)}px,${(a.bottom - b.bottom).toFixed(1)}px,0) scale(${(a.height / b.height).toFixed(4)})`;
          wrap.style.transformOrigin = '0 100%';
          wrap.style.transition = 'none';
          wrap.style.transform = this.zoomAt;
          void wrap.offsetWidth;
          wrap.style.transition = '';
          wrap.style.transform = '';
        }
      }
      const close = this.lb.querySelector('[data-rw-zoom-close]');
      if (close) close.focus({ preventScroll: true });
    }
    setInert(on) {
      this.querySelectorAll('.rw__stage, .rw__head, .rw__controls').forEach(el => { el.inert = on; });
    }
    sizeZoom() {
      const wrap = this.lbStage && this.lbStage.firstElementChild;
      if (!wrap) return;
      const r = this.lbStage.getBoundingClientRect();
      const h = Math.max(160, Math.min(r.height, r.width / 0.5625));
      wrap.style.setProperty('--rw-model-h', h.toFixed(1) + 'px');
      wrap.querySelectorAll('img').forEach(img => { img.sizes = Math.round(h * 0.5625) + 'px'; });
    }
    closeZoom() {
      if (!this.zoomed) return;
      this.zoomed = false;
      this.setInert(false);
      const wrap = this.lbStage.firstElementChild;
      if (wrap && this.zoomAt && !this.reduced) wrap.style.transform = this.zoomAt;
      this.classList.remove('rw--zoom');
      this.lb.setAttribute('aria-hidden', 'true');
      const had = this.lb.contains(document.activeElement);
      clearTimeout(this.zoomT);
      this.zoomT = setTimeout(() => { if (!this.zoomed) this.lbStage.replaceChildren(); }, 950);
      if (had) this.stage.focus({ preventScroll: true });
      this.clearHot();
      this.restartBar();
    }

    /* ---------- feet detection ---------- */
    probe(hero) {
      const url = hero.dataset.probe;
      if (!url) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        try {
          const w = 48, h = Math.max(1, Math.round(48 * img.naturalHeight / img.naturalWidth));
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          const ctx = cv.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(img, 0, 0, w, h);
          const data = ctx.getImageData(0, 0, w, h).data;
          let last = -1;
          for (let y = h - 1; y >= 0 && last < 0; y--) {
            for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 40) { last = y; break; }
          }
          if (last < 0) return;
          const foot = clamp((h - 1 - last) / h, 0, .4).toFixed(4);
          const look = +hero.dataset.index;
          hero.style.setProperty('--rw-foot', foot);
          this.bodies.forEach(b => { if (b.look === look) b.el.style.setProperty('--rw-foot', foot); });
        } catch (_) { /* tainted canvas: keep offset 0 */ }
      };
      img.src = url;
    }

    /* ---------- pickers ---------- */
    initPickers() {
      this.querySelectorAll('[data-rw-picker]').forEach(p => {
        try { p._variants = JSON.parse(p.querySelector('[data-rw-variants]').textContent); } catch (_) { p._variants = []; }
        p._card = p.closest('[data-rw-card]');
        if (p._card) p._card._picker = p;
        this.updatePicker(p, true);
      });
    }
    selected(p) {
      return [...p.querySelectorAll('fieldset.rw__opt')].map(fs => { const c = fs.querySelector('input:checked'); return c ? c.value : null; });
    }
    updatePicker(p, initial) {
      const sel = this.selected(p);
      const vs = p._variants || [];
      const match = vs.find(v => v.a && v.o.every((o, i) => o === sel[i]));
      p.querySelectorAll('input[data-rw-option]').forEach(inp => {
        const oi = +inp.dataset.rwOption;
        const ok = vs.some(v => v.a && v.o[oi] === inp.value && v.o.every((o, j) => j === oi || o === sel[j]));
        const pill = inp.closest('.rw__pill'); if (pill) pill.classList.toggle('is-unavailable', !ok);
      });
      const btn = p.querySelector('[data-rw-confirm]');
      const lab = p.querySelector('[data-rw-confirm-label]');
      if (btn) btn.disabled = !match;
      if (lab) lab.textContent = match ? lab.dataset.add : (this.dataset.msgSoldout || 'Sold out');
      const card = p._card;
      if (card) {
        if (match) card.dataset.selected = String(match.id); else delete card.dataset.selected;
        if (!initial) card.dataset.touched = '1';
      }
    }
    onChange(e) {
      const t = e.target;
      if (t instanceof Element && t.matches('input[data-rw-option]')) {
        const p = t.closest('[data-rw-picker]');
        if (p) this.updatePicker(p, false);
      }
    }
    isOpen(p) { return !!p && (p._sheet || !p.hidden); }
    onPlus(btn) {
      const card = btn.closest('[data-rw-card]');
      if (!card || card.classList.contains('is-added') || card.classList.contains('is-loading')) return;
      if (card.dataset.variantId) { this.addCards([card], null, card.closest('[data-rw-panel]')); return; }
      const p = card._picker;
      if (!p) return;
      if (this.isOpen(p)) this.closePicker(p); else this.openPicker(p);
    }
    openPicker(p, noFocus) {
      const card = p._card;
      if (this.mobile) { this.closeSheets(); this.toSheet(p); }
      else p.hidden = false;
      card.classList.add('is-picking');
      const add = card.querySelector('[data-rw-add]');
      if (add) add.setAttribute('aria-expanded', 'true');
      if (!noFocus) {
        const r = p.querySelector('input:checked') || p.querySelector('input');
        if (r) r.focus({ preventScroll: true });
      }
      if (!this.mobile) this.reveal(card);
    }
    closePicker(p, focus) {
      const card = p._card;
      if (p._sheet) this.dock(p);
      p.hidden = true;
      if (!card) return;
      card.classList.remove('is-picking');
      const add = card.querySelector('[data-rw-add]');
      if (add && !card.classList.contains('is-added')) add.setAttribute('aria-expanded', 'false');
      if (focus && add) add.focus({ preventScroll: true });
    }
    ensureHost() {
      if (this.host) return this.host;
      const h = document.createElement('div');
      h.className = 'rw-sheet-host';
      const scrim = document.createElement('button');
      scrim.className = 'rw__pick-scrim'; scrim.type = 'button';
      scrim.setAttribute('data-rw-pick-close', ''); scrim.tabIndex = -1; scrim.setAttribute('aria-hidden', 'true');
      h.appendChild(scrim);
      h.addEventListener('click', this.onClick);
      h.addEventListener('change', e => { this.onChange(e); this.engage(); });
      h.addEventListener('keydown', this.onKey);
      document.body.appendChild(h);
      this.host = h;
      return h;
    }
    toSheet(p) {
      const h = this.ensureHost();
      const cs = getComputedStyle(this);
      SHEET_VARS.forEach(v => { const val = cs.getPropertyValue(v); if (val) h.style.setProperty(v, val.trim()); });
      h.style.fontFamily = cs.fontFamily; h.style.color = cs.color;
      p._sheet = true;
      p.hidden = false;
      h.appendChild(p);
      this.sheetP = p;
      this.classList.add('rw--picking');
      requestAnimationFrame(() => { if (this.sheetP === p) h.classList.add('is-open'); });
    }
    dock(p) {
      p._sheet = false;
      p.hidden = true;
      if (p._card) p._card.appendChild(p);
      if (this.host) this.host.classList.remove('is-open');
      if (this.sheetP === p) this.sheetP = null;
      this.classList.remove('rw--picking');
    }
    closeSheets() { if (this.sheetP) this.closePicker(this.sheetP); }
    dockAll() {
      if (this.sheetP) { const p = this.sheetP; this.dock(p); p.hidden = false; }
    }

    /* ---------- adding ---------- */
    msg(panel, text) {
      const el = panel && panel.querySelector('[data-rw-msg]');
      if (!el) return;
      el.textContent = text;
      el.classList.remove('is-show');
      if (text) { void el.offsetWidth; el.classList.add('is-show'); }
    }
    confirm(btn) {
      const p = btn.closest('[data-rw-picker]');
      const card = p && p._card;
      if (!card || btn.disabled) return;
      card.dataset.touched = '1';
      if (!card.dataset.selected || card.classList.contains('is-added')) return;
      this.addCards([card], null, card.closest('[data-rw-panel]'));
    }
    async addCards(cards, cta, panel) {
      const items = cards.map(c => ({ id: +(c.dataset.variantId || c.dataset.selected), quantity: 1 }));
      cards.forEach(c => c.classList.add('is-loading'));
      if (cta) cta.classList.add('is-loading');
      this.msg(panel, '');
      try {
        await Bag.add(items);
        cards.forEach(c => this.markAdded(c));
        this.checkComplete(panel);
        return true;
      } catch (_) {
        cards.forEach(c => c.classList.remove('is-loading'));
        this.msg(panel, this.dataset.msgError || 'Couldn’t add to bag. Please try again.');
        return false;
      } finally {
        if (cta) cta.classList.remove('is-loading');
      }
    }
    markAdded(card) {
      card.classList.remove('is-loading');
      card.classList.add('is-added');
      const p = card._picker;
      if (p) this.closePicker(p);
      const add = card.querySelector('[data-rw-add]');
      if (add) { add.setAttribute('aria-label', add.dataset.addedLabel || 'Added to bag'); add.removeAttribute('aria-expanded'); }
      if (this.mobile && !this.reduced && navigator.vibrate) { try { navigator.vibrate(12); } catch (_) {} }
    }
    checkComplete(panel) {
      if (!panel) return;
      const cards = [...panel.querySelectorAll('[data-rw-card]')];
      if (cards.length >= 2 && cards.every(c => c.classList.contains('is-added'))) {
        panel.classList.add('is-complete');
        this.msg(panel, '');
      }
    }
    async addAll(cta) {
      const panel = cta.closest('[data-rw-panel]');
      if (!panel || panel.classList.contains('is-complete') || cta.classList.contains('is-loading')) return;
      this.msg(panel, '');
      const cards = [...panel.querySelectorAll('[data-rw-card]')].filter(c => !c.classList.contains('is-added') && !c.classList.contains('is-soldout'));
      const ready = cards.filter(c => c.dataset.variantId || (c.dataset.touched && c.dataset.selected));
      const pending = cards.filter(c => !ready.includes(c));
      if (ready.length) await this.addCards(ready, cta, panel);
      if (pending.length) {
        const open = this.mobile ? pending.slice(0, 1) : pending;
        open.forEach((c, i) => { if (c._picker && !this.isOpen(c._picker)) this.openPicker(c._picker, i > 0); });
        if (!this.mobile) this.reveal(pending[0]);
        const tpl = this.dataset.msgChoose || 'Pick an option for: [items]';
        this.msg(panel, tpl.replace('[items]', pending.map(c => c.dataset.title).join(', ')));
      }
    }
  }

  function decodeImg(img) {
    const done = () => img.classList.add('is-decoded');
    const fallback = () => { if (img.naturalWidth) done(); };
    img.addEventListener('load', () => {
      if (img.decode) img.decode().then(done, fallback); else done();
    }, { once: true });
    if (img.complete && img.naturalWidth) {
      if (img.decode) img.decode().then(done, fallback); else done();
    }
  }

  if (!customElements.get('runway-section')) customElements.define('runway-section', RunwaySection);
  initBagUI();
})();
