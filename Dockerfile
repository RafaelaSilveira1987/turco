FROM php:8.3-apache
RUN apt-get update \
 && apt-get install -y --no-install-recommends libpq-dev \
 && docker-php-ext-install pdo_pgsql \
 && a2enmod rewrite headers \
 && rm -rf /var/lib/apt/lists/*
RUN printf "upload_max_filesize=8M\npost_max_size=10M\nmax_file_uploads=8\n" > /usr/local/etc/php/conf.d/98-turco-audio.ini
COPY . /var/www/html/
# Rotas no VirtualHost: independentes de .htaccess e de arquivos ocultos no GitHub.
COPY apache-vhost.conf /etc/apache2/sites-available/000-default.conf
RUN chown -R www-data:www-data /var/www/html \
 && apache2ctl -t
EXPOSE 80
CMD ["apache2-foreground"]
