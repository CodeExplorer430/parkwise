# syntax=docker/dockerfile:1
FROM php:8.3-apache

RUN docker-php-ext-install pdo_mysql \
    && a2enmod rewrite headers \
    && { \
        echo 'display_errors=Off'; \
        echo 'log_errors=On'; \
        echo 'error_log=/proc/self/fd/2'; \
        echo 'expose_php=Off'; \
    } > /usr/local/etc/php/conf.d/parkwise.ini

COPY docker/apache-vhost.conf /etc/apache2/sites-available/000-default.conf
COPY backend/ /var/www/html/

RUN mkdir -p /var/www/html/uploads \
    && chown -R www-data:www-data /var/www/html/uploads

EXPOSE 80

HEALTHCHECK --interval=5s --timeout=3s --start-period=5s --retries=10 \
    CMD php -r 'exit(@file_get_contents("http://127.0.0.1/api/health.php") !== false ? 0 : 1);'
