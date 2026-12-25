namespace Server.DTOs;

public sealed class BlogSummaryResponse
{
    public Guid Id { get; set; }
    public required string Title { get; set; }
    public required string Description { get; set; }
    public required string Slug { get; set; }
    public bool HasContent { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<AllCategoryResponse> Categories { get; set; } = [];
}
