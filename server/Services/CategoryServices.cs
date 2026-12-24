using Microsoft.EntityFrameworkCore;
using Server.AppDataContext;
using Server.Models;
using Server.Interfaces;
using Server.DTOs;

namespace Server;

public class CategoryServices : ICategoryServices
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<CategoryServices> _logger;
    public CategoryServices(ApplicationDbContext context, ILogger<CategoryServices> logger)
    {
        _context = context;
        _logger = logger;
    }
    public async Task CreateAsync(CreateCategoryRequest request)
    {
        try
        {
            var category = new Category { Name = request.Name };
            _context.Categories.Add(category);
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException dbEx)
        {
            if (_context.Categories.Any(e => e.Name == request.Name))
            {
                _logger.LogError(dbEx, "An error occurred while creating new Category");
                throw;
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "An error occurred while creating new Category");
            throw new Exception("An error occurred while creating new Category");
        }
    }

    public async Task DeleteAsync(int id)
    {
        var category = await _context.Categories.FindAsync(id);
        if (category == null)
        {
            throw new KeyNotFoundException($"No category with Id {id} found.");
        }
        else
        {
            _context.Categories.Remove(category);
            await _context.SaveChangesAsync();
        }
    }

    public async Task<IEnumerable<AllCategoryResponse>> GetAllAsync()
    {
        var categories = await _context.Categories.ToListAsync();
        var response = categories.Select(category => new AllCategoryResponse { Id = category.Id, Name = category.Name }).ToList();
        if (response == null)
        {
            throw new KeyNotFoundException($"No category found.");
        }
        else
        {
            return response;
        }
    }

    public async Task<Category> GetByIdAsync(int id)
    {
        var category = await _context.Categories.FindAsync(id);
        if (category == null)
        {
            throw new KeyNotFoundException($"No category with Id {id} found.");
        }
        else
        {
            return category;
        }
    }
}
