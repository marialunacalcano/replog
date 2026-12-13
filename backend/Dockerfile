FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Collect admin/DRF static files into /app/staticfiles for WhiteNoise.
# collectstatic only needs some SECRET_KEY to load settings; this one is never used at runtime.
RUN SECRET_KEY=build-only-not-secret python manage.py collectstatic --noinput

EXPOSE 8000

# Production: apply migrations, then start Gunicorn. docker-compose.yml overrides this with runserver for development.
CMD ["sh", "-c", "python manage.py migrate --noinput && gunicorn replog_proj.wsgi:application --workers 2 --bind 0.0.0.0:8000"]
