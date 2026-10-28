# NET-RRUN — Cyberpunk RED Toolkit
# Многоэтапная сборка: 1) собираем статику на Node, 2) отдаём через nginx.

# ============ Этап сборки ============
FROM node:20-alpine AS builder
WORKDIR /app

# Сначала кэшируем зависимости (слои не пересобираются при изменении кода)
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# ============ Этап запуска ============
FROM nginx:alpine AS runner
WORKDIR /usr/share/nginx/html

# Готовая статика из этапа сборки
COPY --from=builder /app/dist ./

# Конфиг nginx с SPA-форсбеком (корректная работа обновления страницы)
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

# nginx на переднем плане (корректные сигналы остановки в Docker)
CMD ["nginx", "-g", "daemon off;"]
