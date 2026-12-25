package com.kalasetu.api.service;

import com.kalasetu.api.entity.Artisan;
import com.kalasetu.api.entity.ChatMessage;
import com.kalasetu.api.entity.Product;
import com.kalasetu.api.exception.ForbiddenException;
import org.springframework.stereotype.Component;

/**
 * Reusable server-side guard enforcing Rule 3 (no same-account self-dealing).
 * Compares user IDs (never emails or role strings) so dual-role users cannot
 * trade with, message, or bookmark their own artisan/product records.
 */
@Component
public class SelfDealingPolicy {

    public static final String ERROR_CODE = "SELF_DEALING_NOT_ALLOWED";
    public static final String ERROR_MESSAGE = "You can't do this on your own products.";

    public boolean isOwnArtisan(Long currentUserId, Artisan artisan) {
        if (currentUserId == null || artisan == null || artisan.getUser() == null) {
            return false;
        }
        return currentUserId.equals(artisan.getUser().getId());
    }

    public boolean isOwnProduct(Long currentUserId, Product product) {
        if (currentUserId == null || product == null) {
            return false;
        }
        return isOwnArtisan(currentUserId, product.getArtisan());
    }

    public void assertNotOwnArtisan(Long currentUserId, Artisan artisan) {
        if (isOwnArtisan(currentUserId, artisan)) {
            throw new ForbiddenException(ERROR_CODE, ERROR_MESSAGE);
        }
    }

    public void assertNotOwnProduct(Long currentUserId, Product product) {
        if (isOwnProduct(currentUserId, product)) {
            throw new ForbiddenException(ERROR_CODE, ERROR_MESSAGE);
        }
    }

    public void assertDifferentUsers(Long buyerUserId, Long sellerUserId) {
        if (buyerUserId != null && buyerUserId.equals(sellerUserId)) {
            throw new ForbiddenException(ERROR_CODE, ERROR_MESSAGE);
        }
    }

    /** Returns true when a chat message belongs to the same person acting as both buyer and seller. */
    public boolean isSelfChat(ChatMessage message) {
        if (message == null || message.getBuyer() == null || message.getArtisan() == null) {
            return false;
        }
        if (message.getBuyer().getUser() == null || message.getArtisan().getUser() == null) {
            return false;
        }
        return message.getBuyer().getUser().getId().equals(message.getArtisan().getUser().getId());
    }
}
