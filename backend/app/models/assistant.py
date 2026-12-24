from pydantic import BaseModel, Field, field_validator


class AssistantBagItem(BaseModel):
    id: int
    name: str
    price: float = Field(ge=0)
    quantity: int = Field(ge=1, le=99)


class AssistantRequest(BaseModel):
    message: str
    bag_items: list[AssistantBagItem] = Field(default_factory=list, max_length=50)

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 1 or len(cleaned) > 500:
            raise ValueError("Message must be between 1 and 500 characters.")
        return cleaned


class AssistantReply(BaseModel):
    reply: str
