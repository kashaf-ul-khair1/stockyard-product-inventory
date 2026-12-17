-- schema.sql
-- Run in the Neon SQL Editor (Project > SQL Editor) on your database.
-- Safe to run more than once: it uses IF NOT EXISTS and ON CONFLICT.
-- If the editor reports an error, run section (1) and then section (2) separately.
-- No admin user is created here. Create the admin with the command in README.md.

-- (1) Tables ---------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
    id            SERIAL PRIMARY KEY,
    sku           VARCHAR(40)  NOT NULL UNIQUE,
    product_name  VARCHAR(150) NOT NULL,
    category      VARCHAR(50)  NOT NULL,
    brand         VARCHAR(100) NOT NULL DEFAULT '',
    price         NUMERIC(11,2) NOT NULL CHECK (price >= 0),
    quantity      INTEGER      NOT NULL CHECK (quantity >= 0),
    supplier_name VARCHAR(150) NOT NULL DEFAULT '',
    color         VARCHAR(60)  NOT NULL DEFAULT '',
    size          VARCHAR(60)  NOT NULL DEFAULT '',
    description   TEXT         NOT NULL DEFAULT '',
    image         TEXT,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

-- (2) Sample products (placeholder PNG images, 64 x 64 px) ----------------

INSERT INTO products
    (sku, product_name, category, brand, price, quantity, supplier_name, color, size, description, image)
VALUES
('ELC-1001', 'Wireless Bluetooth Headphones', 'Electronics', 'SoundCore', 79.99, 42, 'Tech Imports Ltd', 'Black', 'One Size', 'Over-ear headphones with 30-hour battery life and noise cancellation.', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeklEQVR4nO3PsQkAIBDAwB/HwtL9Z3MIi0MIZIDLrH2+brigAS1oQAsa0IIGtKABLWhACxrQgga0oAEtaEALGtCCBrSgAS1oQAsa0IIGtKABLWhACxrQgga0oAEtaEALGtCCBrSgAS1oQAsa0IIGtKABLWhACxrQgscudNWAeVmXXVcAAAAASUVORK5CYII='),
('HOM-2001', 'Smart LED Desk Lamp', 'Home Appliances', 'BrightHome', 34.50, 18, 'Lumen Supplies', 'White', 'Standard', 'Dimmable desk lamp with five colour temperatures and a USB port.', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAe0lEQVR4nO3PQQ0AIBDAsPMvEAE80IEIHg3Jkgno5uz1dcMFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjx2AWVI4mhJK1ckAAAAAElFTkSuQmCC'),
('CLO-3001', 'Cotton Crew-Neck T-Shirt', 'Clothing', 'UrbanThread', 18.00, 120, 'Textile Partners', 'Navy', 'M', 'Soft 100% cotton t-shirt with a relaxed fit.', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAe0lEQVR4nO3PUQkAIBTAwNfEHpaxfwtD+HEIgwW4zdrn64YLGtCCBrSgAS1oQAsa0IIGtKABLWhACxrQgga0oAEtaEALGtCCBrSgAS1oQAsa0IIGtKABLWhACxrQgga0oAEtaEALGtCCBrSgAS1oQAsa0IIGtKABLXjsAnKEgKZvF3Z8AAAAAElFTkSuQmCC'),
('ACC-4001', 'Leather Bifold Wallet', 'Accessories', 'CraftLeather Co', 45.00, 3, 'Hide and Stitch Traders', 'Brown', 'Standard', 'Genuine leather wallet with six card slots.', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAe0lEQVR4nO3PQQ0AIBDAsPOCEwTh/4kIHg3Jkgno5uz1dcMFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjx2AYXTMMS7vznzAAAAAElFTkSuQmCC'),
('BEA-5001', 'Vitamin C Face Serum', 'Beauty', 'GlowLab', 22.75, 65, 'Skin Care Wholesale', 'Clear', '30 ml', 'Brightening serum with vitamin C and hyaluronic acid.', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeklEQVR4nO3PUQkAIBTAwBfbiMYxgiH8OITBAtzm7PV1wwUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWPHYBLTcCDkaNK/4AAAAASUVORK5CYII='),
('HOM-2002', 'Stainless Steel Water Bottle', 'Home Appliances', 'HydroPeak', 24.99, 0, 'Metro Kitchenware', 'Silver', '750 ml', 'Double-wall bottle that keeps drinks cold for 24 hours.', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeklEQVR4nO3PsQkAIBDAwN9/EktLx3MIi0MIZIDLrH2+brigAS1oQAsa0IIGtKABLWhACxrQgga0oAEtaEALGtCCBrSgAS1oQAsa0IIGtKABLWhACxrQgga0oAEtaEALGtCCBrSgAS1oQAsa0IIGtKABLWhACxrQgscu2MMB8Fzs7pAAAAAASUVORK5CYII='),
('CLO-3002', 'Running Shoes', 'Clothing', 'StrideMax', 89.90, 27, 'Sports Gear Distributors', 'Red', 'US 9', 'Lightweight running shoes with breathable mesh.', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeUlEQVR4nO3PwQkAIBDAsBvHp8M7oEP4CEKhA6Rz1v664YIGtKABLWhACxrQgga0oAEtaEALGtCCBrSgAS1oQAsa0IIGtKABLWhACxrQgga0oAEtaEALGtCCBrSgAS1oQAsa0IIGtKABLWhACxrQgga0oAEtaEALHrsfiMDx+44nIAAAAABJRU5ErkJggg=='),
('ELC-1002', 'Smartwatch Fitness Tracker', 'Electronics', 'PulseTech', 129.00, 4, 'Tech Imports Ltd', 'Graphite', 'One Size', 'Tracks steps, heart rate and sleep. Water resistant.', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeUlEQVR4nO3PQQkAMAzAwArra/5FTcQexyAQAZfZPV83XNCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWjBYxc//KCm5VxsDAAAAABJRU5ErkJggg=='),
('HOM-2003', 'Ceramic Coffee Mug Set', 'Home Appliances', 'HomeNest', 28.40, 55, 'Metro Kitchenware', 'Cream', 'Set of 4', 'Four stoneware mugs, dishwasher safe.', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAe0lEQVR4nO3PQQ0AIBDAsPNvEAs8kYAIHg3Jkgno5uz1dcMFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjx2AXXk8nezx9vvAAAAAElFTkSuQmCC'),
('ACC-4002', 'Sunglasses UV Protection', 'Accessories', 'SunVista', 15.99, 2, 'Eyewear Source', 'Tortoise', 'Standard', 'Polarized sunglasses with full UV400 protection.', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeklEQVR4nO3PUQkAIBTAwBfHOMYxviH8OITBAtzm7PV1wwUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWPHYBZeYA4rMEHZIAAAAASUVORK5CYII=')
ON CONFLICT (sku) DO NOTHING;
