# syntax=docker/dockerfile:1
FROM php:8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && docker-php-ext-install pdo_mysql \
    && a2enmod rewrite headers \
    && { \
        echo 'display_errors=Off'; \
        echo 'log_errors=On'; \
        echo 'error_log=/proc/self/fd/2'; \
        echo 'expose_php=Off'; \
    } > /usr/local/etc/php/conf.d/parkwise.ini

COPY docker/apache-vhost.conf /etc/apache2/sites-available/000-default.conf
COPY docker/entrypoint.sh /usr/local/bin/parkwise-entrypoint.sh
COPY backend/ /var/www/html/

RUN chmod +x /usr/local/bin/parkwise-entrypoint.sh \
    && mkdir -p /var/www/html/uploads \
    && chown -R www-data:www-data /var/www/html/uploads

EXPOSE 80

HEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=10 \
    CMD php -r '$p = getenv("PORT") ?: "80"; exit(@file_get_contents("http://127.0.0.1:" . $p . "/api/health.php") !== false ? 0 : 1);'

ENTRYPOINT ["/usr/local/bin/parkwise-entrypoint.sh"]
