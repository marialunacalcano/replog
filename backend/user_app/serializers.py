from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.authtoken.models import Token

from .models import User


class UserSerializer(serializers.ModelSerializer):
    token = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "email", "password", "preferred_unit", "token"]
        extra_kwargs = {"password": {"write_only": True}}

    def get_token(self, obj):
        return obj.auth_token.key

    def validate_email(self, value):
        # The model's unique check is case-sensitive, so also check ignoring case
        value = value.lower()
        taken = User.objects.filter(email__iexact=value)
        if self.instance:
            taken = taken.exclude(id=self.instance.id)
        if taken.exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate_password(self, value):
        # Django's AUTH_PASSWORD_VALIDATORS: length, common, numeric, similar to email.
        # At sign-up there is no user yet, so build an unsaved one to compare against the email.
        user = self.instance or User(email=self.initial_data.get("email", ""))
        validate_password(value, user=user)
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if password:
            instance.set_password(password)
        instance.save()
        if password:
            # A new password logs out every old session: replace the token
            Token.objects.filter(user=instance).delete()
            Token.objects.create(user=instance)
        return instance
