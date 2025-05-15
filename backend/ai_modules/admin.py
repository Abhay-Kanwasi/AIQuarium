from django.contrib import admin

from .models import AIModel

@admin.register(AIModel)
class AIModelAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'rating', 'is_favorite')
    search_fields = ('name', 'categories')
    list_filter = ('is_favorite',)
    ordering = ('-rating',)