-- CreateIndex
CREATE INDEX "Product_inStock_createdAt_idx"
    ON "Product" ("inStock", "createdAt" DESC);
