U = "https://images.unsplash.com/photo-{}?crop=entropy&cs=srgb&fm=jpg&q=80&w=600"

CATEGORIES = [
    {"id": "fresh", "name": "Fruits & Veggies", "image": U.format("1542838132-92c53300491e")},
    {"id": "dairy", "name": "Dairy & Bakery", "image": U.format("1529258283598-8d6fe60b27f4")},
    {"id": "snacks", "name": "Munchies & Drinks", "image": U.format("1591735200387-c29c7d0ec3d3")},
    {"id": "electronics", "name": "Electronics", "image": U.format("1546435770-a3e426bf472b")},
    {"id": "beauty", "name": "Beauty & Care", "image": U.format("1713768704571-6aeb0d0e5105")},
    {"id": "home", "name": "Home & Kitchen", "image": U.format("1605714363694-cb8b2aac4be6")},
]


def _p(id, name, cat, price, mrp, rating, eta, size, img, badge=None, trending=False, featured=False, desc=""):
    return {
        "id": id, "name": name, "category": cat, "price": price, "mrp": mrp, "rating": rating,
        "eta": eta, "size": size, "image": U.format(img), "badge": badge,
        "trending": trending, "featured": featured, "description": desc,
    }


PRODUCTS = [
    _p("p1", "Alphonso Mangoes (Ratnagiri)", "fresh", 399, 499, 4.9, 12, "6 pcs", "1601493700631-2b16ec4b4716", "Bestseller", True, True, "Hand-picked, naturally ripened Ratnagiri Alphonso."),
    _p("p2", "Farm Greens & Avocado Basket", "fresh", 249, 299, 4.8, 10, "1.2 kg", "1542838132-92c53300491e", "Organic", False, True, "Seasonal greens, avocado and herbs from local farms."),
    _p("p3", "Vine Tomatoes", "fresh", 49, 65, 4.6, 9, "500 g", "1582284540020-8acbe03f4924", None, True, False, "Juicy, firm tomatoes for curries and salads."),
    _p("p4", "Cherry Tomatoes", "fresh", 89, 110, 4.7, 10, "250 g", "1524593166156-312f362cada0", "Fresh", False, False, "Sweet snacking cherry tomatoes."),
    _p("p5", "Farmhouse Milk & Sourdough Combo", "dairy", 159, 190, 4.8, 8, "1 L + 400 g", "1529258283598-8d6fe60b27f4", "Morning Pick", True, False, "Fresh toned milk with a crusty sourdough loaf."),
    _p("p6", "Butter Brioche Buns", "dairy", 129, 150, 4.7, 11, "4 pcs", "1679458219939-4f6347c55460", None, False, True, "Soft, golden brioche baked this morning."),
    _p("p7", "Country Loaf & A2 Milk", "dairy", 179, 220, 4.6, 12, "1 L + 500 g", "1595275522477-c3ce3ca9714b", None, False, False, "Rustic country bread with A2 cow milk."),
    _p("p8", "Nachos & Cola Party Pack", "snacks", 199, 260, 4.5, 9, "2 items", "1591735200387-c29c7d0ec3d3", "Hot Deal", True, False, "Crunchy nachos with chilled cola."),
    _p("p9", "Artisan Snack Box", "snacks", 349, 450, 4.8, 11, "400 g", "1772651392135-b891a5e4f8a3", "Chef Special", True, True, "Cookies, crackers and gourmet bites."),
    _p("p10", "Sony WH Noise Cancelling Headphones", "electronics", 4999, 6999, 4.9, 15, "1 unit", "1546435770-a3e426bf472b", "Hot Deal", True, True, "Industry-leading ANC with 30h battery."),
    _p("p11", "True Wireless Earbuds Pro", "electronics", 1799, 2999, 4.6, 14, "1 unit", "1568614213442-9023b31ca184", "Trending", True, False, "Punchy bass, 24h case, IPX5."),
    _p("p12", "Smartwatch Active 2", "electronics", 2499, 3999, 4.5, 15, "1 unit", "1566036655097-0dbc3253a818", None, False, True, "AMOLED, SpO2, 7-day battery."),
    _p("p13", "Minimal Gadget Dock & Stand", "electronics", 1299, 1799, 4.7, 14, "1 unit", "1515940175183-6798529cb860", None, False, False, "Aluminium stand for phone and earbuds."),
    _p("p14", "Vitamin C Glow Serum", "beauty", 549, 799, 4.7, 12, "30 ml", "1713768704571-6aeb0d0e5105", "Bestseller", True, True, "10% Vitamin C for brighter skin."),
    _p("p15", "Hyaluronic Hydra Serum", "beauty", 499, 699, 4.6, 12, "30 ml", "1710410815589-dd83514104d0", None, False, False, "Deep hydration for all skin types."),
    _p("p16", "Matte Ceramic Mug", "home", 299, 399, 4.8, 13, "350 ml", "1605714363694-cb8b2aac4be6", None, True, False, "Handcrafted stoneware mug, dishwasher safe."),
    _p("p17", "Café Essentials Mug Set", "home", 699, 999, 4.7, 13, "Set of 2", "1727803633591-011b7ca44591", "New", False, True, "Two minimalist mugs for slow mornings."),
]

CAT_NAMES = {c["id"]: c["name"] for c in CATEGORIES}


def catalog_text():
    return "\n".join(
        f'{p["id"]} | {p["name"]} | {CAT_NAMES[p["category"]]} | ₹{p["price"]} (MRP ₹{p["mrp"]}) | {p["size"]} | ★{p["rating"]} | {p["eta"]} min | {p["description"]}'
        for p in PRODUCTS
    )
