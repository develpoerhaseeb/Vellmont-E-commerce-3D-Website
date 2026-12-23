/* =============================================================================
   VELLMONT PRODUCTS DATA (products.js)
   Single source of truth for collection cards, search suggestions, and orders.
   Synchronizes local definitions with live database records seamlessly.
   ============================================================================= */

const BASE_PRODUCTS = [
  // --- FORMAL (6 Products) ---
  {
    id: 'classic-oxford',
    numericId: 1,
    name: 'Classic Oxford',
    category: 'Formal',
    description: 'Hand-finished full-grain leather, leather sole.',
    price: 18500,
    stock: 12,
    image: 'images/shoes/classic-oxford.jpg',
    image_url: 'images/shoes/classic-oxford.jpg',
    originalImage: 'frames/f_0170.jpg',
    imageAlt: 'Vellmont Classic Oxford in hand-finished calfskin leather',
    sizes: ['40', '41', '42', '43', '44', '45']
  },
  {
    id: 'cap-toe-derby',
    numericId: 2,
    name: 'Cap Toe Derby',
    category: 'Formal',
    description: 'Signature cap-toe stitching, Goodyear welted.',
    price: 21000,
    stock: 5,
    image: 'images/shoes/cap-toe-derby.jpg',
    image_url: 'images/shoes/cap-toe-derby.jpg',
    originalImage: 'frames/f_0100.jpg',
    imageAlt: 'Vellmont Cap Toe Derby with signature stitching',
    sizes: ['40', '41', '42', '43', '44', '45']
  },
  {
    id: 'gold-edition',
    numericId: 3,
    name: 'Gold Edition',
    category: 'Formal',
    description: 'Limited release with a burnished gold finish.',
    price: 24500,
    stock: 2,
    image: 'images/shoes/gold-edition.jpg',
    image_url: 'images/shoes/gold-edition.jpg',
    originalImage: 'frames/f_0230.jpg',
    imageAlt: 'Vellmont Gold Edition limited release oxford',
    badge: 'LIMITED EDITION',
    sizes: ['41', '42', '43', '44']
  },
  {
    id: 'heritage-brogue',
    numericId: 4,
    name: 'Heritage Brogue',
    category: 'Formal',
    description: 'Wingtip brogue detailing, hand-burnished calfskin.',
    price: 22000,
    stock: 8,
    image: 'images/shoes/heritage-brogue.jpg',
    image_url: 'images/shoes/heritage-brogue.jpg',
    imageAlt: 'Vellmont Heritage Brogue wingtip calfskin shoe',
    sizes: ['40', '41', '42', '43', '44', '45']
  },
  {
    id: 'monk-strap-noir',
    numericId: 5,
    name: 'Monk Strap Noir',
    category: 'Formal',
    description: 'Double monk strap in deep black full-grain leather.',
    price: 23500,
    stock: 6,
    image: 'images/shoes/monk-strap-noir.jpg',
    image_url: 'images/shoes/monk-strap-noir.jpg',
    imageAlt: 'Vellmont Monk Strap Noir in black full-grain leather',
    sizes: ['40', '41', '42', '43', '44', '45']
  },
  {
    id: 'royal-tan-oxford',
    numericId: 6,
    name: 'Royal Tan Oxford',
    category: 'Formal',
    description: 'Tan patina oxford, made to age beautifully.',
    price: 25000,
    stock: 3,
    image: 'images/shoes/royal-tan-oxford.jpg',
    image_url: 'images/shoes/royal-tan-oxford.jpg',
    imageAlt: 'Vellmont Royal Tan Oxford with tan patina leather',
    sizes: ['40', '41', '42', '43', '44', '45']
  },

  // --- LOAFERS (3 Products) ---
  {
    id: 'penny-loafer',
    numericId: 7,
    name: 'Penny Loafer',
    category: 'Loafers',
    description: 'Soft-structured loafer with hand-stitched moccasin toe.',
    price: 19500,
    stock: 10,
    image: 'images/shoes/penny-loafer.jpg',
    image_url: 'images/shoes/penny-loafer.jpg',
    imageAlt: 'Vellmont Penny Loafer with hand-stitched moccasin toe',
    sizes: ['40', '41', '42', '43', '44', '45']
  },
  {
    id: 'tassel-loafer',
    numericId: 8,
    name: 'Tassel Loafer',
    category: 'Loafers',
    description: 'Classic tassel detail on supple full-grain leather.',
    price: 20500,
    stock: 7,
    image: 'images/shoes/tassel-loafer.jpg',
    image_url: 'images/shoes/tassel-loafer.jpg',
    imageAlt: 'Vellmont Tassel Loafer on supple full-grain leather',
    sizes: ['40', '41', '42', '43', '44', '45']
  },
  {
    id: 'suede-driver',
    numericId: 9,
    name: 'Suede Driver',
    category: 'Loafers',
    description: 'Featherlight suede driving loafer with flexible sole.',
    price: 18000,
    stock: 9,
    image: 'images/shoes/suede-driver.jpg',
    image_url: 'images/shoes/suede-driver.jpg',
    imageAlt: 'Vellmont Suede Driver with flexible driving sole',
    sizes: ['40', '41', '42', '43', '44', '45']
  },

  // --- JOGGERS (3 Products) ---
  {
    id: 'leather-runner',
    numericId: 10,
    name: 'Leather Runner',
    category: 'Joggers',
    description: 'Premium leather upper with cushioned all-day comfort.',
    price: 16500,
    stock: 12,
    image: 'images/shoes/leather-runner.jpg',
    image_url: 'images/shoes/leather-runner.jpg',
    imageAlt: 'Vellmont Leather Runner with cushioned sole',
    sizes: ['40', '41', '42', '43', '44', '45']
  },
  {
    id: 'urban-jogger',
    numericId: 11,
    name: 'Urban Jogger',
    category: 'Joggers',
    description: 'Sleek low-profile jogger for city streets.',
    price: 15000,
    stock: 15,
    image: 'images/shoes/urban-jogger.jpg',
    image_url: 'images/shoes/urban-jogger.jpg',
    imageAlt: 'Vellmont Urban Jogger low-profile city sneaker',
    sizes: ['40', '41', '42', '43', '44', '45']
  },
  {
    id: 'gold-trainer',
    numericId: 12,
    name: 'Gold Trainer',
    category: 'Joggers',
    description: 'Minimal trainer with a subtle burnished gold accent.',
    price: 17500,
    stock: 5,
    image: 'images/shoes/gold-trainer.jpg',
    image_url: 'images/shoes/gold-trainer.jpg',
    imageAlt: 'Vellmont Gold Trainer with burnished gold accent',
    sizes: ['40', '41', '42', '43', '44', '45']
  },

  // --- BOOTS (3 Products) ---
  {
    id: 'chelsea-boot',
    numericId: 13,
    name: 'Chelsea Boot',
    category: 'Boots',
    description: 'Elastic-gusset ankle boot with Goodyear-welted sole.',
    price: 26000,
    stock: 4,
    image: 'images/shoes/chelsea-boot.jpg',
    image_url: 'images/shoes/chelsea-boot.jpg',
    imageAlt: 'Vellmont Chelsea Boot with Goodyear-welted sole',
    sizes: ['40', '41', '42', '43', '44', '45']
  },
  {
    id: 'suede-chukka',
    numericId: 14,
    name: 'Suede Chukka',
    category: 'Boots',
    description: 'Premium suede desert boot, lightweight and breathable.',
    price: 20500,
    stock: 9,
    image: 'images/shoes/suede-chukka.jpg',
    image_url: 'images/shoes/suede-chukka.jpg',
    imageAlt: 'Vellmont Suede Chukka desert boot in premium suede',
    sizes: ['40', '41', '42', '43', '44', '45']
  },
  {
    id: 'combat-boot',
    numericId: 15,
    name: 'Combat Boot',
    category: 'Boots',
    description: 'Rugged leather boot with a refined luxury finish.',
    price: 27500,
    stock: 6,
    image: 'images/shoes/combat-boot.jpg',
    image_url: 'images/shoes/combat-boot.jpg',
    imageAlt: 'Vellmont Combat Boot in rugged luxury leather',
    sizes: ['40', '41', '42', '43', '44', '45']
  }
];

// Stock Badge Label Helper
function getStockLabel(p) {
  const stock = Number(p.stock) || 0;
  if (stock <= 0) return { text: 'SOLD OUT', cls: 'out' };
  if (stock <= 3) return { text: 'ONLY ' + stock + ' LEFT', cls: 'low' };
  return { text: 'IN STOCK: ' + stock, cls: 'in' };
}

// Database merger: preserves live stock & database IDs without resetting existing records
function mergeWithDatabase(baseList, dbList) {
  if (!Array.isArray(dbList) || dbList.length === 0) {
    return baseList.map((item) => ({ ...item }));
  }

  const map = new Map();
  baseList.forEach((b) => {
    map.set(b.name.toLowerCase(), { ...b });
  });

  dbList.forEach((row) => {
    const key = (row.name || '').toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.stock = typeof row.stock === 'number' ? row.stock : existing.stock;
      existing.numericId = row.id || existing.numericId;
      if (row.price) existing.price = Number(row.price);
      if (row.category) existing.category = row.category;
      if (row.badge) existing.badge = row.badge;
      if (row.image_url) {
        existing.image_url = row.image_url;
        existing.image = row.image_url;
      }
      map.set(key, existing);
    } else {
      const slug = (row.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      map.set(key, {
        id: slug || ('prod-' + row.id),
        numericId: row.id,
        name: row.name,
        category: row.category || 'Formal',
        description: row.description || '',
        price: Number(row.price) || 0,
        stock: typeof row.stock === 'number' ? row.stock : 0,
        image: row.image_url || ('images/shoes/' + slug + '.jpg'),
        image_url: row.image_url || ('images/shoes/' + slug + '.jpg'),
        imageAlt: row.name + ' - Vellmont Luxury Footwear',
        badge: row.badge || undefined,
        sizes: row.sizes || ['40', '41', '42', '43', '44', '45']
      });
    }
  });

  return Array.from(map.values());
}

let cachedProducts = null;

async function getProductsUnified(force) {
  if (cachedProducts && !force) {
    return cachedProducts;
  }

  let dbProducts = [];
  if (window.VM && window.VM.sb && window.VM.configured) {
    try {
      const { data, error } = await window.VM.sb.from('products').select('*').order('id');
      if (!error && Array.isArray(data) && data.length > 0) {
        dbProducts = data;
      }
    } catch (err) {
      console.warn('Supabase fetch notice, using local products:', err);
    }
  }

  cachedProducts = mergeWithDatabase(BASE_PRODUCTS, dbProducts);
  window.PRODUCTS = cachedProducts;
  if (window.VM) {
    window.VM.products = cachedProducts;
  }
  return cachedProducts;
}

// Global Exports & Hooks
window.BASE_PRODUCTS = BASE_PRODUCTS;
window.PRODUCTS = BASE_PRODUCTS;
window.VM = window.VM || {};
window.VM.products = BASE_PRODUCTS;
window.VM.getProducts = getProductsUnified;
window.VM.stockLabel = getStockLabel;
