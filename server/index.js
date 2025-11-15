import cors from "cors";
import crypto from "crypto";
import express from "express";
import { readFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Using a JSON file as dummy data instead of a real database
const loadProducts = async () => {
  const file = path.join(__dirname, "dummy-products.json");
  return JSON.parse(await readFile(file, "utf-8"));
};

const findProduct = async (id) => {
  const products = await loadProducts();
  return products.find((p) => Number(p.id) === Number(id));
};

const getLast100Products = async () => {
  const products = await loadProducts();
  return products.slice(-100).sort((a, b) => b.created_at - a.created_at);
};

const app = express();
app.use(cors("*"));

app.get("/products", async (req, res) => {
  const products = await getLast100Products();
  const etag = crypto.createHash("md5").update(JSON.stringify(products)).digest("hex");

  if (req.headers["if-none-match"] === etag) {
    return res.status(304).end();
  }

  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("ETag", etag);
  res.json({ data: products });
});

app.get("/products/:id", async (req, res) => {
  const product = await findProduct(req.params.id);
  if (!product) return res.status(404).json({ error: "Not found" });

  const lastModified = new Date(product.updated_at).toUTCString();

  if (req.headers["if-modified-since"] === lastModified) {
    return res.status(304).end();
  }

  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Last-Modified", lastModified);
  res.json({ data: product });
});

app.listen(8080, () => {
  console.log("Server running at http://localhost:8080");
});
