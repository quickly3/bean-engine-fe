
<!-- pm2 start --name bean-fe "sudo ng serve --host 0.0.0.0 --port 80 --disable-host-check --configuration production" -->


pm2 start "http-server dist/bean-engine-fe -p 8080 -c 31536000" --name bean-fe

## Ubuntu 部署：Nginx 安装 + 8080 反向代理到 80

前置条件：前端已构建到 `dist/bean-engine-fe`，并通过 http-server 在 `8080` 端口运行（见上面的 pm2 命令）。

### 1. 安装 Nginx

```bash
sudo apt update
sudo apt install -y nginx
```

启动并设置开机自启：

```bash
sudo systemctl start nginx
sudo systemctl enable nginx
sudo systemctl status nginx
```

### 2. 开放 80 端口

```bash
sudo ufw allow 'Nginx HTTP'
sudo ufw allow 80/tcp
sudo ufw reload
```

如果服务器在云厂商（阿里云 / 腾讯云 / AWS 等），还需要在安全组中放行 80 端口。

### 3. 配置反向代理（80 → 8080）

新建站点配置：

```bash
sudo vim /etc/nginx/sites-available/bean-engine-fe
```

内容如下：

```nginx
server {
    listen 80;
    server_name _;          # 有域名就填域名，如 searchgank.com

    client_max_body_size 20m;

    # gzip 压缩
    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1k;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }

    # 静态资源长缓存（Angular 产物带 hash，可放心缓存）
    location ~* \.(?:js|css|woff2?|ttf|eot|svg|png|jpg|jpeg|gif|ico)$ {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

启用站点并删除默认站点（否则 80 端口会被默认站点抢占）：

```bash
sudo ln -sf /etc/nginx/sites-available/bean-engine-fe /etc/nginx/sites-enabled/bean-engine-fe
sudo rm -f /etc/nginx/sites-enabled/default
```

检查配置并重载：

```bash
sudo nginx -t
sudo systemctl reload nginx
```

### 4. 后端联调说明

前端请求走 https/http 同源时，如果需要由 Nginx 转发到后端 3000 端口，追加一个 location：

```nginx
    location /api/ {
        proxy_pass http://127.0.0.1:3000/;
        proxy_http_version 1.1;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
```

注意：`proxy_pass` 末尾带 `/` 会去掉 `/api` 前缀；如果后端接口本身带 `/api` 前缀，则写成 `proxy_pass http://127.0.0.1:3000;`（不带斜杠）。

### 5. 常用运维命令

```bash
sudo nginx -t                  # 检查配置语法
sudo systemctl reload nginx    # 平滑重载配置
sudo systemctl restart nginx   # 重启
sudo tail -f /var/log/nginx/access.log    # 访问日志
sudo tail -f /var/log/nginx/error.log     # 错误日志
```

### 6. 前端更新发布流程

```bash
# 1. 构建
npm run build

# 2. 重启静态服务（http-server 指向新产物）
pm2 restart bean-fe

# 3. Nginx 无需重启，除非修改了 nginx 配置
```

### 7. 排错

- 访问 80 端口出现 Nginx 欢迎页：`/etc/nginx/sites-enabled/default` 未删除。
- 502 Bad Gateway：8080 端口服务未启动，`pm2 list` 或 `curl -I http://127.0.0.1:8080` 检查。
- 权限问题：低于 1024 的端口需要 root 或 `CAP_NET_BIND_SERVICE` 能力，Nginx 本身以 root 启动 master 进程，通常无需额外配置。
