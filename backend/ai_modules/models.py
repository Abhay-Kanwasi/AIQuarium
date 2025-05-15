from django.db import models

class AIModel(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    categories = models.JSONField(default=list)      
    rating = models.FloatField()
    image_url = models.CharField(max_length=255)
    link = models.CharField(max_length=255)
    features = models.JSONField(default=list)        
    is_favorite = models.BooleanField(default=False)

    def __str__(self):
        return self.name