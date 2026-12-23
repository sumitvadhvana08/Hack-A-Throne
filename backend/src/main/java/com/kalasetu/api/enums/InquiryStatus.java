package com.kalasetu.api.enums;

public enum InquiryStatus {
    @SuppressWarnings("java:S115")
    new_inquiry,
    countered,
    accepted,
    declined;

    public static InquiryStatus fromApiValue(String value) {
        if ("new".equalsIgnoreCase(value)) {
            return new_inquiry;
        }
        return InquiryStatus.valueOf(value.trim().toLowerCase());
    }

    public String toApiValue() {
        return this == new_inquiry ? "new" : name();
    }
}
